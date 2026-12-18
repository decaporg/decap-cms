import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { insertSection, nextVersion, parseCommit, renderNotes } from './changelog.mjs';

const REPO = 'decaporg/decap-cms';
const SHA = 'a'.repeat(40);

describe('parseCommit', () => {
  it('reads type, scope and subject, dropping PR numbers and ticket IDs at the end', () => {
    const commit = parseCommit(SHA, 'fix(widget-code): keep the closer on Enter (#2193) (#2200)', REPO);
    assert.equal(commit.type, 'fix');
    assert.equal(commit.scope, 'widget-code');
    assert.equal(commit.subject, 'keep the closer on Enter');
    assert.equal(commit.breaking, false);

    assert.equal(parseCommit(SHA, 'refactor(core): drop the shape (DCMS-1907)', REPO).subject, 'drop the shape');
  });

  it('marks breaking changes from the bang or the footer, keeping the footer text', () => {
    assert.equal(parseCommit(SHA, 'feat(core)!: remove the seam', REPO).breaking, true);

    const message = [
      'refactor(backends): drop a backend',
      '',
      'Some context.',
      '',
      'BREAKING CHANGE: `backend.name: aws-cognito-github-proxy` no longer',
      'resolves.',
      'Co-Authored-By: Someone <someone@example.com>',
    ].join('\n');
    const commit = parseCommit(SHA, message, REPO);
    assert.equal(commit.breaking, true);
    assert.equal(commit.breakingNote, '`backend.name: aws-cognito-github-proxy` no longer resolves.');
  });

  it('collects the PRs of this repo from Ported-from trailers', () => {
    const message = [
      'fix(widget-richtext): keep the line breaks',
      '',
      'Ported-from: decaporg/decap-cms@60dc6abf6 (#8099)',
      'Ported-from: decaporg/decap-cms@e5e776111',
      'Ported-from: someone/else@1234567 (#5)',
    ].join('\n');
    assert.deepEqual(parseCommit(SHA, message, REPO).portedPrs, [8099]);
  });

  it('keeps a subject that is not a Conventional Commit, without a type', () => {
    const commit = parseCommit(SHA, 'Update README.md', REPO);
    assert.equal(commit.type, null);
    assert.equal(commit.subject, 'Update README.md');
  });
});

describe('nextVersion', () => {
  it('moves a prerelease to the next number on its channel, even for breaking changes', () => {
    assert.equal(nextVersion('4.0.0-beta.0'), '4.0.0-beta.1');
    assert.equal(nextVersion('4.0.0-beta.9', { commits: [{ breaking: true }] }), '4.0.0-beta.10');
  });

  it('switches channel forwards only', () => {
    assert.equal(nextVersion('4.0.0-beta.4', { channel: 'rc' }), '4.0.0-rc.0');
    assert.equal(nextVersion('4.0.0-rc.0', { channel: 'rc' }), '4.0.0-rc.1');
    assert.throws(() => nextVersion('4.0.0-rc.1', { channel: 'beta' }), /back from rc to beta/);
    assert.throws(() => nextVersion('4.0.0-beta.1', { channel: 'gamma' }), /Unknown prerelease channel/);
  });

  it('graduates a prerelease to its stable version', () => {
    assert.equal(nextVersion('4.0.0-rc.2', { graduate: true }), '4.0.0');
    assert.throws(() => nextVersion('4.0.0', { graduate: true }), /not a prerelease/);
  });

  it('bumps a stable version from the commits', () => {
    assert.equal(nextVersion('4.0.0', { commits: [{ type: 'fix' }] }), '4.0.1');
    assert.equal(nextVersion('4.0.1', { commits: [{ type: 'fix' }, { type: 'feat' }] }), '4.1.0');
    assert.equal(nextVersion('4.1.0', { commits: [{ type: 'fix', breaking: true }] }), '5.0.0');
    assert.equal(nextVersion('4.1.0', { commits: [{ type: 'feat' }], channel: 'beta' }), '4.2.0-beta.0');
  });
});

describe('renderNotes', () => {
  const commit = (message, extra = {}) => ({ ...parseCommit(SHA, message, REPO), ...extra });
  const tags = { repo: REPO, fromTag: 'decap-cms@4.0.0-beta.0', toTag: 'decap-cms@4.0.0-beta.1' };

  it('lists breaking changes, features and fixes, links PRs and credits authors', () => {
    const notes = renderNotes({
      ...tags,
      commits: [
        commit('fix(core): resolve cached media assets', { prs: [8112], authors: ['fcpimenta'] }),
        commit('feat(core)!: remove the seam\n\nBREAKING CHANGE: the `llm` prop is gone.', { authors: ['sempostma'] }),
        commit('test: pin the loader'),
        commit('fix: never move other entries'),
        commit('feat(app): add a thing', { authors: ['dependabot[bot]'] }),
      ],
    });

    assert.match(
      notes,
      /^### Breaking changes\n\n- \*\*core:\*\* remove the seam \(\[a{7}\]\(.*\/commit\/a{40}\)\) by @sempostma\n\n {2}the `llm` prop is gone\./,
    );
    assert.match(notes, /### Features\n\n- \*\*app:\*\* add a thing \(\[a{7}\]\([^)]*\)\)\n/);
    assert.match(
      notes,
      /### Fixes\n\n- \*\*core:\*\* resolve cached media assets \(\[#8112\]\(https:\/\/github\.com\/decaporg\/decap-cms\/pull\/8112\)\) by @fcpimenta\n- never move/,
    );
    assert.match(
      notes,
      /1 internal change \(refactors, tests, docs, tooling\) not listed\. Full diff: \[decap-cms@4\.0\.0-beta\.0\.\.\.decap-cms@4\.0\.0-beta\.1\]\(https:\/\/github\.com\/decaporg\/decap-cms\/compare\/decap-cms%404\.0\.0-beta\.0\.\.\.decap-cms%404\.0\.0-beta\.1\)$/,
    );
  });

  it('says so when nothing changed, or nothing users notice', () => {
    assert.equal(renderNotes({ ...tags, commits: [] }), 'No changes since decap-cms@4.0.0-beta.0.');
    assert.match(
      renderNotes({ ...tags, commits: [commit('chore: tidy'), commit('docs: fix a typo')] }),
      /^No user-facing changes: 2 internal changes since/,
    );
  });
});

describe('insertSection', () => {
  it('adds the section above the newest one', () => {
    const before = '# decap-cms\n\n## 4.0.0-beta.0\n\nFirst.\n';
    assert.equal(
      insertSection(before, 'decap-cms', '4.0.0-beta.1', 'Second.'),
      '# decap-cms\n\n## 4.0.0-beta.1\n\nSecond.\n\n## 4.0.0-beta.0\n\nFirst.\n',
    );
  });

  it('creates a CHANGELOG, and refuses a version it already has', () => {
    assert.equal(
      insertSection(null, '@decap/cli', '4.0.0-beta.1', 'Notes.'),
      '# @decap/cli\n\n## 4.0.0-beta.1\n\nNotes.\n',
    );
    assert.throws(() => insertSection('# x\n\n## 1.0.0\n', 'x', '1.0.0', 'Notes.'), /already has a 1\.0\.0 section/);
  });
});
