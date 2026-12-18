#!/usr/bin/env node

/**
 * Tags each released version and opens a draft GitHub prerelease for it, once verify.mjs has
 * confirmed the version is public.
 *
 *   node scripts/release/github-release.mjs --dir=<pack dir> [--prerelease]
 *
 * Needs `gh` with GH_TOKEN (contents: write) and GITHUB_REPOSITORY. For each package in the pack
 * manifest:
 * - creates the tag `<name>@<version>` at the commit the tarballs were packed from (the same
 *   commit the npm provenance names), or accepts an existing tag at that commit;
 * - creates a draft release with that version's CHANGELOG section as its body, unless a release
 *   for the tag exists already.
 *
 * The release is left as a draft on purpose: a maintainer reads it, adds highlights when the release
 * has some, then publishes it. Safe to re-run.
 */

import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { changelogSection, logger, PACK_MANIFEST, parseArgs, ROOT } from './lib.mjs';

const log = logger('github-release');

function gh(args, { allowFailure = false } = {}) {
  try {
    return execFileSync('gh', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (e) {
    if (allowFailure) {
      return null;
    }
    throw new Error(`gh ${args.join(' ')}: ${e.stderr || e.message}`);
  }
}

/** The commit an existing tag points at (annotated tags dereferenced), or null when there is no tag. */
function taggedCommit(repo, tag) {
  const ref = gh(['api', `repos/${repo}/git/ref/tags/${tag}`, '--jq', '.object.type + " " + .object.sha'], {
    allowFailure: true,
  });
  if (!ref) {
    return null;
  }
  const [type, sha] = ref.trim().split(' ');
  return type === 'tag' ? gh(['api', `repos/${repo}/git/tags/${sha}`, '--jq', '.object.sha']).trim() : sha;
}

function ensureTag(repo, tag, sha) {
  const existing = taggedCommit(repo, tag);
  if (existing) {
    if (existing !== sha) {
      throw new Error(`tag ${tag} exists at ${existing}, not at the released commit ${sha}`);
    }
    log.info(`tag ${tag} already at ${sha}`);
    return;
  }
  gh(['api', `repos/${repo}/git/refs`, '-f', `ref=refs/tags/${tag}`, '-f', `sha=${sha}`]);
  log.info(`tagged ${tag} at ${sha}`);
}

/**
 * Tags that already have a release, drafts included. `gh release view <tag>` cannot be used: the
 * API's release-by-tag lookup does not return drafts, so a re-run would draft a duplicate.
 */
function releasedTags(repo) {
  const listing = gh(['api', '--paginate', `repos/${repo}/releases?per_page=100`, '--jq', '.[].tag_name']);
  return new Set(listing.split('\n').filter(Boolean));
}

function ensureDraftRelease(repo, existing, tag, notes, prerelease) {
  if (existing.has(tag)) {
    log.info(`release ${tag} already exists (possibly as a draft), leaving it alone`);
    return;
  }
  const notesFile = join(mkdtempSync(join(tmpdir(), 'decap-notes-')), 'notes.md');
  writeFileSync(notesFile, `${notes}\n`);
  const args = ['release', 'create', tag, '--repo', repo, '--verify-tag', '--draft', '--title', tag];
  args.push('--notes-file', notesFile);
  if (prerelease) {
    args.push('--prerelease');
  }
  gh(args);
  log.info(`drafted release ${tag}`);
}

function main() {
  const options = parseArgs(process.argv.slice(2), ['dir', 'prerelease']);
  if (!options.dir || options.dir === true) {
    throw new Error('--dir=<pack dir> is required');
  }
  const repo = process.env.GITHUB_REPOSITORY;
  if (!repo) {
    throw new Error('GITHUB_REPOSITORY is not set');
  }
  const { head, packages } = JSON.parse(readFileSync(join(resolve(options.dir), PACK_MANIFEST), 'utf8'));
  const existing = releasedTags(repo);

  for (const pkg of packages) {
    const tag = `${pkg.name}@${pkg.version}`;
    const changelog = readFileSync(join(ROOT, pkg.dir, 'CHANGELOG.md'), 'utf8');
    const notes = changelogSection(changelog, pkg.version);
    if (!notes) {
      throw new Error(`${pkg.dir}/CHANGELOG.md has no "## ${pkg.version}" section`);
    }
    ensureTag(repo, tag, head);
    ensureDraftRelease(repo, existing, tag, notes, Boolean(options.prerelease));
  }
}

try {
  main();
} catch (e) {
  log.error(e.message);
  process.exit(1);
}
