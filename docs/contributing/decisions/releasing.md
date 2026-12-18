# Releasing the v4 line

How `decap-cms` and `@decap/cli` 4.x prereleases get from the `v4` branch to npm, and why it works
this way. Decided December 2026 for the first v4 beta (roadmap issue decaporg/decap-roadmap#64).
Decap CMS 3 keeps its own pipeline on `main`, untouched by this.

## In short

1. Commit subjects are the release notes. `feat`, `fix`, `perf` and breaking (`!`) subjects become
   CHANGELOG lines, so write them for people who run Decap sites.
2. To release, a maintainer runs `pnpm release:version` on an up-to-date `v4`. For every package
   that changed since its last release tag, it bumps the version (`4.0.0-beta.1` to `beta.2`) and
   writes the CHANGELOG section from the commits in between, then commits `chore(release): publish`.
   The maintainer reviews it and pushes. No release PR.
3. The push starts `.github/workflows/release-v4.yml`: build, test, pack, install the tarballs like
   a site would, then **stage** them on npm under the `next` dist-tag, with provenance.
4. A release-team member approves the staged versions on npmjs.com with 2FA. Only then are they
   public.
5. The workflow checks what npm serves, tags each version (`decap-cms@4.0.0-beta.1`), and drafts a
   GitHub prerelease from the CHANGELOG section. A maintainer adds highlights and publishes it.

## Decisions

### `next` dist-tag, `-beta.N` / `-rc.N` versions

Prereleases are versioned `4.0.0-beta.N`, later `4.0.0-rc.N`, and always published under the `next`
dist-tag. Testers use `npm install decap-cms@next` and
`https://cdn.jsdelivr.net/npm/decap-cms@next/dist/decap-cms.js`.

- `beta` was taken: on every v3 package it points at the current 3.x release, and the v3 line has
  published its own betas under it. Sharing the tag would let a v3 beta silently move v4 testers
  back to 3.x.
- One tag carries the beta and the RC phases, so the install command and CDN URL in the announcement
  never change. Storybook does the same; Payload, Vite and Astro use `beta`, but none of them runs a
  second release line that also publishes betas.
- A version range does not work for testers: `decap-cms@4` (npm or jsDelivr) matches no prerelease
  and resolves to nothing until 4.0.0.

### Staged publishing, approved by a person with 2FA

The workflow authenticates with npm trusted publishing (OIDC, no token) and runs
`npm stage publish`. A staged version is uploaded and scanned but not public until someone with
publish rights approves it with 2FA, on npmjs.com or with `npm stage approve`.

- A hijacked GitHub account, a leaked workflow token or a bad workflow change cannot ship a release
  on its own: the last step needs an npm maintainer's second factor.
- The v3 line publishes directly (`npm publish` over OIDC). npm calls that "direct publishing" and,
  since September 2026, new trusted-publisher entries allow only staging unless direct publishing is
  ticked.
- Approvers must be npm maintainers of the package, so the release team is defined on npm, not on
  GitHub. Release team: Martin Jagodic and Sem Postma.

### Versions and notes from commits, like v3

The v3 line runs `lerna version --conventional-commits`: the release is whatever was committed since
the last release tag, and nobody writes anything extra per PR. The v4 line keeps that model with
`pnpm release:version` (`scripts/release/version.mjs`), a small script instead of a tool:

- Changesets, tried first, needs a changeset file in every PR and a release PR per release.
  `changeset publish` also refuses a custom dist-tag in pre mode, and changesets 3 needs pnpm 10.
- release-please also works through a release PR.
- lerna and conventional-changelog would list the commits, but link them wrongly (see below), and
  their publish step does not stage.

For each package, the release covers the commits since the tag `<name>@<current version>`, which the
workflow creates when that version is public:

- Only the first-parent history of `v4` counts. decaporg `main` is merged into `v4` with `-s ours`
  (`chore: record decaporg/decap-cms main ... as merged`) and its fixes are ported as their own
  commits with a `Ported-from:` trailer; following the merge would list those v3 commits twice. A
  squash-merged PR is one commit, so one entry.
- A commit counts for a package when it touches the package folder, or changes the catalog entry
  (`pnpm-workspace.yaml`) of one of its dependencies.
- Breaking changes (with their `BREAKING CHANGE:` footer), features, fixes, performance changes and
  reverts are listed, grouped by scope. Other types are only counted, with a link to the full diff.
- Trailing `(#N)` and `(DCMS-nnn)` are dropped from subjects. The PR link is added from GitHub
  instead (next point), and commits from before v4 moved to decaporg carry `laikacms/decap-cms` PR
  numbers that GitHub would link to unrelated decaporg PRs. Ticket IDs mean nothing outside the
  team.
- Links and credit come from GitHub (`gh`): a ported commit links the decaporg PR its trailer names
  and credits that PR's author, so v3 contributors are credited for fixes that reach v4. A commit
  merged by a decaporg PR links that PR. Anything else links the commit and credits its author,
  except commits made under an agent's identity (`noreply@anthropic.com`), which GitHub maps to an
  unrelated account.

The generated section is a draft: the maintainer reads it before pushing, rewords lines that only
make sense to us, and adds highlights at the top. It becomes the npm CHANGELOG and the GitHub
release body.

| Script               | Job                                                                      |
| -------------------- | ------------------------------------------------------------------------ |
| `version.mjs`        | `pnpm release:version`: bumps changed packages, writes CHANGELOGs.       |
| `changelog.mjs`      | The pure part of it (commit parsing, next version, notes); unit-tested.  |
| `plan.mjs`           | Which packages have a version not on npm yet; refuses unsafe tags.       |
| `pack.mjs`           | `pnpm pack`, then checks each manifest (specifiers, name, `engines`).    |
| `smoke.mjs`          | npm-installs the tarballs into a fresh project; Vite-builds decap-cms.   |
| `publish.mjs`        | `npm stage publish` each tarball; "already staged/published" is done.    |
| `verify.mjs`         | Waits for the approval, then checks manifest, provenance commit and tag. |
| `github-release.mjs` | Tags the released commit and drafts the GitHub prerelease.               |

Packing stays with pnpm, the only client that resolves `catalog:` and `workspace:` specifiers; the
tarballs are then tested and uploaded as they are, so what is tested is what ships. Publishing uses
npm >= 11.15, the client that documents OIDC and staging. The scripts carry over what the v3 line
learned the hard way (issue #7979): a re-run must be safe after a partial publish, and npm serves a
new version, its provenance and its dist-tag minutes apart, so verification waits instead of
failing.

### `@decap/cli` follows the major version of Decap CMS

The v4 CLI is `@decap/cli` 4.0.0-beta.N, so every package of the v4 line carries major version 4.
`main` keeps publishing the 0.x CLI under `latest` for Decap CMS 3; the ranges cannot collide.

Each package has its own prerelease counter: a release bumps only the packages that changed, so
`decap-cms` can be at `beta.7` while the CLI is at `beta.3`. Moving to RC or to 4.0.0 moves every
package at once. If matching numbers turn out to matter more than skipping empty releases,
version.mjs can bump every package on every release instead (lockstep); that is a small change.

### Starting point: 4.0.0-beta.0

Both packages start at `4.0.0-beta.0`, released as they are with a hand-written CHANGELOG entry. The
workflow tags them on release, and `pnpm release:version` counts from those tags.

The v4 line was previously published as `@laikacms/decap-cms` (4.0.0 to 4.2.0). That name is not
used by this pipeline; it should be deprecated on npm with a pointer to `decap-cms@next`.

v4 is developed on the `v4` branch of `decaporg/decap-cms`; it used to be developed in
`laikacms/decap-cms` and synced here. Release commits and their tags are made on `v4` itself and
must stay on it: if `v4` were rewritten (force-pushed), the next release would start from a tag that
is no longer on the branch.

## One-time setup

Before the first release (merging the PR that adds this pipeline stages both 4.0.0-beta.0 versions):

- **npm trusted publishers**, one per package, by a maintainer with 2FA (npm >= 11.15). They sit
  next to the v3 line's existing entry; npm allows up to 10 per package.

  ```sh
  npm trust github decap-cms --file release-v4.yml --repo decaporg/decap-cms --env npm-v4 --allow-stage-publish
  npm trust github @decap/cli --file release-v4.yml --repo decaporg/decap-cms --env npm-v4 --allow-stage-publish
  ```
- **npm maintainers**: every release-team member must be able to approve, for example
  `npm owner add <npm-user> decap-cms` and the same for `@decap/cli`.
- **GitHub environment `npm-v4`**: deployment branches limited to `v4`. No required reviewers are
  needed; the npm approval is the human gate.
- **Tag ruleset** on `decap-cms@*` and `@decap/cli@*`: block updates and deletions, so a released
  tag can never be moved to other code (the next release counts from it). The workflow creates these
  tags with its own token; check that the ruleset still lets it before also restricting who may
  create them.

Recommended alongside, for both lines:

- Package access on npm: "Require two-factor authentication and disallow tokens", once the v3 line
  is confirmed to publish over OIDC only.
- Repository Actions settings: default `GITHUB_TOKEN` permissions read-only (every workflow declares
  what it needs).
- The `production` environment used by the v3 line has no reviewers and no branch limit; limit it to
  `main`.
- Immutable releases (repository settings): once a GitHub release is published, its tag and assets
  cannot change. Drafts stay editable, which is how the workflow leaves them.

## Cutting a release

1. Bring `v4` up to date, with tags: `git switch v4 && git pull && git fetch --tags`.
2. `pnpm release:version --dry-run` prints the new versions and their notes without writing
   anything. Needs `gh` signed in for PR links and credit (`--offline` skips that).
3. `pnpm release:version` writes the versions and CHANGELOG sections and commits
   `chore(release): publish`. Edit the new sections if needed (reword, add highlights) and
   `git commit --amend`.
4. `git push origin v4`. The `Release v4` workflow plans, tests, packs and stages.
5. Approve each staged version, on npmjs.com (the package's staged versions) or from a terminal:

   ```sh
   npm stage list decap-cms
   npm stage approve <id>
   ```
6. The workflow's `release` job verifies, tags and drafts the GitHub prerelease. If it timed out
   waiting, re-run that job after approving.
7. Read the draft and publish it.

To move from beta to RC: `pnpm release:version --channel=rc` (gives `4.0.0-rc.0`; there is no way
back to beta). The dist-tag stays `next`.

## At 4.0.0

Not done yet; recorded so the GA release does not rediscover it.

- `pnpm release:version --graduate` gives `4.0.0`. Its generated notes cover only the last RC; put a
  summary of the whole v4 line (or a link to the announcement) on top.
- The workflow publishes under `latest`: drop `--require-prerelease` and set `DIST_TAG`.
- 3.x patches from then on go out under a `v3` dist-tag, never `latest`.
- `npx @decap/cli` then runs CLI 4 for v3 sites too: either CLI 4 keeps working as the local proxy
  for Decap CMS 3, or the v3 docs pin `@decap/cli@0`.
- Deprecate the split v3 packages (`decap-cms-app`, `decap-cms-core`, ...) and `decap-server` on
  npm, pointing at `decap-cms` and `@decap/cli`.
- Users on an unversioned CDN URL (`unpkg.com/decap-cms/...`) move to 4.0.0 on release day.
- The READMEs and the announcement say `decap-cms@next` for installs, CDN URLs and the config schema
  URL; switch them back to the plain name (or `@4`).
