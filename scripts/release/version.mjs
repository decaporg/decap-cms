#!/usr/bin/env node

/**
 * Prepares a release: bumps every package that changed since its last release and writes its
 * CHANGELOG section from the commits, then commits `chore(release): publish`. Pushing that commit
 * to v4 starts the release workflow, which publishes the new versions.
 *
 *   pnpm release:version [--channel=rc | --graduate] [--dry-run] [--no-commit] [--offline] [--repo=owner/name]
 *
 * For each publishable package:
 * 1. The last release is the tag `<name>@<version in package.json>`, which the release workflow
 *    creates once that version is public. Without that tag the run stops: either the tags are not
 *    fetched (`git fetch --tags`), or that version has not been released yet.
 * 2. Its commits are the ones on this branch's first-parent history since that tag that touch the
 *    package folder, or change the catalog version of one of its dependencies in
 *    pnpm-workspace.yaml. First-parent, because decaporg main is merged into v4 with `-s ours` (its
 *    fixes are ported as their own commits, with a `Ported-from:` trailer), and following the merges
 *    would list those v3 commits a second time. A squash-merged PR is one commit, so one entry.
 *    A package without commits is left alone, unless the release changes channel (--channel,
 *    --graduate): then every package moves, so a whole release line shares its stage.
 * 3. The next version is chosen by changelog.mjs#nextVersion: the next prerelease number by
 *    default, `--channel=rc` to go from beta to rc, `--graduate` for the stable version.
 * 4. The notes list the breaking changes, features, fixes, performance changes and reverts. Unless
 *    --offline, GitHub supplies each entry's PR (the decaporg PR a `Ported-from:` trailer names, or
 *    the PR that merged the commit) and its author, credited by @login; otherwise the entry links
 *    the commit.
 *
 * Review the new CHANGELOG sections before pushing (edit them and amend the commit if needed): they
 * are the npm CHANGELOG and the body of the GitHub release.
 */

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

import { insertSection, isNotable, nextVersion, parseCommit, renderNotes, tagName } from './changelog.mjs';
import { logger, parseArgs, publishablePackages, ROOT } from './lib.mjs';

const log = logger('version');

const RELEASE_BRANCH = 'v4';
const DEFAULT_REPO = 'decaporg/decap-cms';
const CATALOG_FILE = 'pnpm-workspace.yaml';
const CONSUMER_DEPENDENCY_FIELDS = ['dependencies', 'peerDependencies', 'optionalDependencies'];
const GRAPHQL_BATCH = 50;
/**
 * Author addresses that are not a person's. Agents commit as `Claude <noreply@anthropic.com>`, and
 * GitHub links that address to an unrelated account, so crediting it would mention a stranger.
 */
const UNCREDITED_AUTHOR_EMAILS = new Set(['noreply@anthropic.com']);

function git(args) {
  return execFileSync('git', args, {
    cwd: ROOT,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    maxBuffer: 256 * 1024 * 1024,
  });
}

function hasTag(tag) {
  try {
    git(['rev-parse', '--quiet', '--verify', `refs/tags/${tag}^{commit}`]);
    return true;
  } catch {
    return false;
  }
}

function checkWorkingCopy({ dryRun }) {
  if (!dryRun && git(['status', '--porcelain']).trim()) {
    throw new Error('The working tree has uncommitted changes; commit or stash them first');
  }
  const branch = git(['rev-parse', '--abbrev-ref', 'HEAD']).trim();
  if (branch !== RELEASE_BRANCH) {
    log.info(`Warning: on ${branch}, not ${RELEASE_BRANCH}. Only a push to ${RELEASE_BRANCH} publishes.`);
  }
  let behind = '0';
  try {
    behind = git(['rev-list', '--count', 'HEAD..@{upstream}']).trim();
  } catch {
    log.info('Warning: this branch has no upstream, so it is not checked against the remote');
  }
  if (behind !== '0') {
    throw new Error(`This branch is ${behind} commit(s) behind its upstream; pull first`);
  }
}

/** Commits since `tag` on the first-parent history that touch any of `paths`, oldest first. */
function commitsSince(tag, paths) {
  const output = git([
    'log',
    '--first-parent',
    '--no-merges',
    '--reverse',
    '--format=%H%x1f%ae%x1f%B%x1e',
    `${tag}..HEAD`,
    '--',
    ...paths,
  ]);
  return output
    .split('\x1e')
    .map(record => record.trim())
    .filter(Boolean)
    .map(record => {
      const [sha, email, message] = record.split('\x1f');
      return { sha, email, message };
    });
}

/** The dependency names a catalog commit changed: the keys on its added or removed catalog lines. */
function catalogChanges(sha) {
  const diff = git(['show', '--format=', '--unified=0', sha, '--', CATALOG_FILE]);
  const names = new Set();
  for (const line of diff.split('\n')) {
    const match = /^[+-]\s+['"]?(@?[^'"\s:]+)['"]?\s*:\s*\S/.exec(line);
    if (match && !line.startsWith('+++') && !line.startsWith('---')) {
      names.add(match[1]);
    }
  }
  return names;
}

function consumerDependencies(dir) {
  const manifest = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
  return new Set(CONSUMER_DEPENDENCY_FIELDS.flatMap(field => Object.keys(manifest[field] || {})));
}

/** The package's commits since its last release, parsed. */
function packageCommits(pkg, fromTag, repo) {
  const dir = relative(ROOT, pkg.dir);
  const own = new Set(commitsSince(fromTag, [dir]).map(commit => commit.sha));
  const dependencies = consumerDependencies(pkg.dir);
  return commitsSince(fromTag, [dir, CATALOG_FILE])
    .filter(({ sha }) => own.has(sha) || [...catalogChanges(sha)].some(name => dependencies.has(name)))
    .map(({ sha, email, message }) => ({ ...parseCommit(sha, message, repo), email }));
}

function graphql(query) {
  const output = execFileSync('gh', ['api', 'graphql', '-f', `query=${query}`], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    maxBuffer: 64 * 1024 * 1024,
  });
  return JSON.parse(output).data;
}

function chunks(items, size) {
  const result = [];
  for (let i = 0; i < items.length; i += size) {
    result.push(items.slice(i, i + size));
  }
  return result;
}

/**
 * Adds `prs` and `authors` to each notable commit from GitHub: a commit ported from a decaporg PR
 * credits that PR and its author; a commit a PR merged (squash or merge commit) credits that PR;
 * any other commit credits its GitHub author (see UNCREDITED_AUTHOR_EMAILS). A commit GitHub does
 * not know (not pushed) keeps its commit link.
 */
function addGitHubDetails(commits, repo) {
  const [owner, name] = repo.split('/');
  const notable = commits.filter(isNotable);
  const prAuthors = new Map();
  const commitDetails = new Map();

  const portedPrs = [...new Set(notable.flatMap(commit => commit.portedPrs))];
  for (const batch of chunks(portedPrs, GRAPHQL_BATCH)) {
    const fields = batch.map(pr => `p${pr}: pullRequest(number: ${pr}) { author { login } }`).join('\n');
    const repository = graphql(`query { repository(owner: "${owner}", name: "${name}") { ${fields} } }`).repository;
    for (const pr of batch) {
      prAuthors.set(pr, repository[`p${pr}`]?.author?.login ?? null);
    }
  }

  for (const batch of chunks(notable.filter(commit => commit.portedPrs.length === 0), GRAPHQL_BATCH)) {
    const fields = batch
      .map(
        ({ sha }) =>
          `c${sha}: object(oid: "${sha}") { ... on Commit { author { user { login } } associatedPullRequests(first: 5) { nodes { number merged mergeCommit { oid } author { login } } } } }`,
      )
      .join('\n');
    const repository = graphql(`query { repository(owner: "${owner}", name: "${name}") { ${fields} } }`).repository;
    for (const { sha } of batch) {
      commitDetails.set(sha, repository[`c${sha}`]);
    }
  }

  for (const commit of notable) {
    if (commit.portedPrs.length) {
      commit.prs = commit.portedPrs;
      commit.authors = [...new Set(commit.portedPrs.map(pr => prAuthors.get(pr)).filter(Boolean))];
      continue;
    }
    const details = commitDetails.get(commit.sha);
    if (!details) {
      continue;
    }
    const pr = details.associatedPullRequests.nodes.find(node => node.merged && node.mergeCommit?.oid === commit.sha);
    if (pr) {
      commit.prs = [pr.number];
      commit.authors = pr.author?.login ? [pr.author.login] : [];
    } else if (!UNCREDITED_AUTHOR_EMAILS.has(commit.email.toLowerCase())) {
      commit.authors = details.author?.user?.login ? [details.author.user.login] : [];
    }
  }
}

function writeVersion(dir, from, to) {
  const file = join(dir, 'package.json');
  const text = readFileSync(file, 'utf8');
  if (JSON.parse(text).version !== from) {
    throw new Error(`${file} is not at ${from}`);
  }
  writeFileSync(file, text.replace(/("version":\s*")[^"]+(")/, `$1${to}$2`));
  return file;
}

function writeChangelog(dir, name, version, notes) {
  const file = join(dir, 'CHANGELOG.md');
  const current = existsSync(file) ? readFileSync(file, 'utf8') : null;
  writeFileSync(file, insertSection(current, name, version, notes));
  return file;
}

function main() {
  const options = parseArgs(process.argv.slice(2), ['channel', 'graduate', 'dry-run', 'no-commit', 'offline', 'repo']);
  const dryRun = Boolean(options['dry-run']);
  const repo = typeof options.repo === 'string' ? options.repo : DEFAULT_REPO;
  const channel = typeof options.channel === 'string' ? options.channel : null;
  const graduate = Boolean(options.graduate);
  const changesChannel = Boolean(channel || graduate);
  if (graduate && channel) {
    throw new Error('Pass either --channel or --graduate, not both');
  }

  checkWorkingCopy({ dryRun });

  const plan = [];
  for (const pkg of publishablePackages()) {
    const fromTag = tagName(pkg.name, pkg.version);
    if (!hasTag(fromTag)) {
      throw new Error(
        `No tag ${fromTag}. Run \`git fetch --tags\`; if the tag is still missing, ${pkg.name}@${pkg.version} has not been released yet (see the release workflow).`,
      );
    }
    const commits = packageCommits(pkg, fromTag, repo);
    if (commits.length === 0 && !changesChannel) {
      log.info(`${pkg.name}@${pkg.version}: no changes since ${fromTag}, skipping`);
      continue;
    }
    const version = nextVersion(pkg.version, { commits, channel, graduate });
    plan.push({ pkg, fromTag, version, commits });
    const notable = commits.filter(isNotable).length;
    log.info(`${pkg.name}: ${pkg.version} -> ${version} (${commits.length} commits, ${notable} listed)`);
  }

  if (plan.length === 0) {
    log.info('Nothing to release');
    return;
  }

  if (options.offline) {
    log.info('Offline: entries link their commits, without PRs or authors');
  } else {
    try {
      addGitHubDetails(plan.flatMap(item => item.commits), repo);
    } catch (e) {
      log.info(
        `Warning: could not look up PRs and authors on GitHub (${
          e.stderr || e.message
        }); entries link their commits. Pass --offline to skip the lookup.`,
      );
    }
  }

  const files = [];
  for (const { pkg, fromTag, version, commits } of plan) {
    const notes = renderNotes({ commits, repo, fromTag, toTag: tagName(pkg.name, version) });
    if (dryRun) {
      console.log(`\n## ${pkg.name}@${version}\n\n${notes}\n`);
      continue;
    }
    files.push(writeVersion(pkg.dir, pkg.version, version), writeChangelog(pkg.dir, pkg.name, version, notes));
  }

  if (dryRun) {
    log.info('Dry run: nothing written');
    return;
  }

  const released = plan.map(({ pkg, version }) => `- ${tagName(pkg.name, version)}`).join('\n');
  if (options['no-commit']) {
    log.info(`Wrote the versions and CHANGELOG sections, not committed:\n${released}`);
    return;
  }
  git(['add', '--', ...files]);
  execFileSync('git', ['commit', '--quiet', '-m', 'chore(release): publish', '-m', released], {
    cwd: ROOT,
    stdio: 'inherit',
  });
  log.info(`Committed chore(release): publish\n${released}`);
  log.info(`Review the CHANGELOG sections (git show), amend if needed, then push to ${RELEASE_BRANCH} to publish.`);
}

try {
  main();
} catch (e) {
  log.error(e.message);
  process.exit(1);
}
