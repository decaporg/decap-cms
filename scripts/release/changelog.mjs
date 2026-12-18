/**
 * The pure part of version.mjs: reading Conventional Commits, choosing the next version and writing
 * a CHANGELOG section. No git, network or file access here, so changelog.test.mjs can cover it.
 */

export const CHANNELS = ['alpha', 'beta', 'rc'];

/** The commit types that are listed in the notes, in the order of their sections. */
const SECTIONS = [
  ['feat', 'Features'],
  ['fix', 'Fixes'],
  ['perf', 'Performance'],
  ['revert', 'Reverts'],
];

const HEADER = /^(?<type>[a-z]+)(?:\((?<scope>[^)]*)\))?(?<bang>!)?: (?<subject>.+)$/;
/** `(#123)` and ticket IDs like `(DCMS-1971)` at the end of a subject, any number of them. */
const TRAILING_REFS = /(?:\s*\((?:#\d+|[A-Z][A-Z0-9]*-\d+)\))+\s*$/;
const BREAKING_FOOTER = /^BREAKING[ -]CHANGE: ?/;
const TRAILER_LINE = /^[A-Z][\w-]*: /;
const PORTED_FROM = /^Ported-from: (.+)$/gim;
const PORTED_REF = /([\w.-]+\/[\w.-]+)@[0-9a-f]+(?:\s*\(#(\d+)\))?/g;

/**
 * One commit, from its full message. `type` is null when the subject is not a Conventional Commit.
 * `portedPrs` are the PR numbers in `repo` named by `Ported-from:` trailers.
 */
export function parseCommit(sha, message, repo) {
  const [header, ...rest] = message.trim().split('\n');
  const body = rest.join('\n');
  const match = HEADER.exec(header.trim());
  const breakingNote = parseBreakingNote(body);

  const portedPrs = [];
  for (const [, trailer] of body.matchAll(PORTED_FROM)) {
    for (const [, refRepo, pr] of trailer.matchAll(PORTED_REF)) {
      if (pr && refRepo === repo) {
        portedPrs.push(Number(pr));
      }
    }
  }

  if (!match) {
    return { sha, type: null, scope: null, subject: header.trim(), breaking: false, breakingNote, portedPrs };
  }
  const { type, scope, bang, subject } = match.groups;
  return {
    sha,
    type,
    scope: scope || null,
    subject: subject.replace(TRAILING_REFS, '').trim(),
    breaking: Boolean(bang) || breakingNote !== null,
    breakingNote,
    portedPrs,
  };
}

/** The text of a `BREAKING CHANGE:` footer, up to the next blank line or trailer, on one line. */
function parseBreakingNote(body) {
  const lines = body.split('\n');
  const start = lines.findIndex(line => BREAKING_FOOTER.test(line));
  if (start === -1) {
    return null;
  }
  const parts = [lines[start].replace(BREAKING_FOOTER, '')];
  for (const line of lines.slice(start + 1)) {
    if (!line.trim() || TRAILER_LINE.test(line)) {
      break;
    }
    parts.push(line.trim());
  }
  return parts.join(' ').trim() || null;
}

/** A commit users notice: it gets a line in the notes. */
export function isNotable(commit) {
  return commit.breaking || SECTIONS.some(([type]) => type === commit.type);
}

export function parseVersion(version) {
  const match = /^(\d+)\.(\d+)\.(\d+)(?:-([a-z]+)\.(\d+))?$/.exec(version);
  if (!match || (match[4] && !CHANNELS.includes(match[4]))) {
    throw new Error(`Unsupported version ${version}: expected x.y.z or x.y.z-<${CHANNELS.join('|')}>.n`);
  }
  return {
    base: `${match[1]}.${match[2]}.${match[3]}`,
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
    channel: match[4] ?? null,
    number: match[5] === undefined ? null : Number(match[5]),
  };
}

/**
 * The version after `current`:
 * - a prerelease moves to the next number on its channel (4.0.0-beta.3 -> 4.0.0-beta.4), whatever
 *   the commits are: the major version is the one being prepared;
 * - `channel` moves a prerelease to another channel (beta -> rc), never back;
 * - `graduate` drops the prerelease (4.0.0-rc.2 -> 4.0.0);
 * - a stable version takes the Conventional Commits bump (breaking: major, feat: minor, otherwise
 *   patch), as the first prerelease of it when `channel` is given.
 */
export function nextVersion(current, { commits = [], channel = null, graduate = false } = {}) {
  const version = parseVersion(current);
  if (channel && !CHANNELS.includes(channel)) {
    throw new Error(`Unknown prerelease channel ${channel}: expected one of ${CHANNELS.join(', ')}`);
  }
  if (graduate && channel) {
    throw new Error('Choose either a prerelease channel or graduating to a stable version, not both');
  }

  if (graduate) {
    if (!version.channel) {
      throw new Error(`${current} is not a prerelease, so there is nothing to graduate`);
    }
    return version.base;
  }

  if (version.channel) {
    const target = channel ?? version.channel;
    if (CHANNELS.indexOf(target) < CHANNELS.indexOf(version.channel)) {
      throw new Error(`Refusing to move ${current} back from ${version.channel} to ${target}`);
    }
    return target === version.channel
      ? `${version.base}-${target}.${version.number + 1}`
      : `${version.base}-${target}.0`;
  }

  const bumped = commits.some(commit => commit.breaking)
    ? `${version.major + 1}.0.0`
    : commits.some(commit => commit.type === 'feat')
    ? `${version.major}.${version.minor + 1}.0`
    : `${version.major}.${version.minor}.${version.patch + 1}`;
  return channel ? `${bumped}-${channel}.0` : bumped;
}

export function tagName(name, version) {
  return `${name}@${version}`;
}

export function compareUrl(repo, fromTag, toTag) {
  return `https://github.com/${repo}/compare/${encodeURIComponent(fromTag)}...${encodeURIComponent(toTag)}`;
}

function references(commit, repo) {
  const prs = commit.prs ?? [];
  const links = prs.length
    ? prs.map(pr => `[#${pr}](https://github.com/${repo}/pull/${pr})`)
    : [`[${commit.sha.slice(0, 7)}](https://github.com/${repo}/commit/${commit.sha})`];
  const authors = (commit.authors ?? []).filter(login => !login.endsWith('[bot]'));
  const credit = authors.length ? ` by ${authors.map(login => `@${login}`).join(', ')}` : '';
  return ` (${links.join(', ')})${credit}`;
}

function entry(commit, repo) {
  const scope = commit.scope ? `**${commit.scope}:** ` : '';
  return `- ${scope}${commit.subject}${references(commit, repo)}`;
}

/** Scoped entries first, by scope; the commit order is kept within a scope. */
function byScope(commits) {
  return commits
    .map((commit, index) => ({ commit, index }))
    .sort((a, b) => {
      const scopeA = a.commit.scope ?? '￿';
      const scopeB = b.commit.scope ?? '￿';
      return scopeA === scopeB ? a.index - b.index : scopeA.localeCompare(scopeB);
    })
    .map(({ commit }) => commit);
}

/**
 * The body of a CHANGELOG section (everything under `## <version>`), from the commits since the
 * previous release, oldest first. Each commit may carry `prs` and `authors`, which version.mjs
 * looks up on GitHub; without them the entry links its commit.
 */
export function renderNotes({ commits, repo, fromTag, toTag }) {
  const blocks = [];

  const breaking = byScope(commits.filter(commit => commit.breaking));
  if (breaking.length) {
    const lines = breaking.map(commit => {
      const line = entry(commit, repo);
      return commit.breakingNote ? `${line}\n\n  ${commit.breakingNote}` : line;
    });
    // An entry with a note is two paragraphs; keep the list loose then, so every entry reads alike.
    const separator = breaking.some(commit => commit.breakingNote) ? '\n\n' : '\n';
    blocks.push(`### Breaking changes\n\n${lines.join(separator)}`);
  }

  for (const [type, title] of SECTIONS) {
    const listed = byScope(commits.filter(commit => commit.type === type && !commit.breaking));
    if (listed.length) {
      blocks.push(`### ${title}\n\n${listed.map(commit => entry(commit, repo)).join('\n')}`);
    }
  }

  const unlisted = commits.filter(commit => !isNotable(commit)).length;
  const diff = `[${fromTag}...${toTag}](${compareUrl(repo, fromTag, toTag)})`;
  if (commits.length === 0) {
    blocks.push(`No changes since ${fromTag}.`);
  } else if (blocks.length === 0) {
    blocks.push(`No user-facing changes: ${plural(unlisted, 'internal change')} since ${fromTag}. Full diff: ${diff}`);
  } else {
    const other = unlisted
      ? `${plural(unlisted, 'internal change')} (refactors, tests, docs, tooling) not listed. `
      : '';
    blocks.push(`${other}Full diff: ${diff}`);
  }

  return blocks.join('\n\n');
}

function plural(count, noun) {
  return `${count} ${noun}${count === 1 ? '' : 's'}`;
}

/** `changelog` with a `## <version>` section added above the newest one (or created). */
export function insertSection(changelog, name, version, notes) {
  const section = `## ${version}\n\n${notes}\n`;
  if (!changelog) {
    return `# ${name}\n\n${section}`;
  }
  if (changelog.split('\n').some(line => line.trim() === `## ${version}`)) {
    throw new Error(`The CHANGELOG of ${name} already has a ${version} section`);
  }
  const lines = changelog.split('\n');
  const newest = lines.findIndex(line => line.startsWith('## '));
  if (newest === -1) {
    return `${changelog.trimEnd()}\n\n${section}`;
  }
  return [...lines.slice(0, newest), ...section.split('\n'), ...lines.slice(newest)].join('\n');
}
