# CONTRIBUTING

Contributions are always welcome, no matter how large or small. Before contributing, please read the
[code of conduct](CODE_OF_CONDUCT.md).

This repository is a pnpm workspace. The published `decap-cms` fork of Decap CMS lives in
`packages/decap-cms/`, where the former monorepo packages live under `src/`; see the root
[README.md](README.md#repository-layout) for the current list of workspace packages under
`packages/`. The root only carries repo-wide tooling and delegates every script into the packages,
so all commands below run from the repo root. Background on the restructure and the workspace layout
is in [restructure.md](docs/contributing/decisions/restructure.md).

## Setup

> Install [Node.js](https://nodejs.org/) 24 or later. The repo uses pnpm 9 (see `packageManager` in
> `package.json`; `corepack enable` sets it up).

```sh
git clone https://github.com/decaporg/decap-cms
cd decap-cms
pnpm install
```

## Available scripts

| Command                                      | What it does                                                                                                           |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `pnpm typecheck`                             | TypeScript check across decap-cms's src, playwright, storybook, and node configs, and @decap/cli (5 `tsc` invocations) |
| `pnpm lint` / `pnpm format`                  | ESLint / dprint                                                                                                        |
| `pnpm test`                                  | Vitest, single run (`pnpm test:watch` for watch mode)                                                                  |
| `pnpm test:ci`                               | build + lint + typecheck + unit tests per package, plus root doc-consistency checks; run this before opening a PR      |
| `pnpm test:e2e`                              | Playwright end-to-end tests (builds and serves the demo itself)                                                        |
| `pnpm build`                                 | Compiles each package to its `dist/` (`packages/decap-cms/dist/`, `packages/decap/dist/`)                              |
| `pnpm build:dev-test && pnpm serve:dev-test` | Demo app on http://localhost:5174                                                                                      |

The demo app uses the in-memory `test-repo` backend with fixtures from
`packages/decap-cms/dev-test/repo-fixtures.js` and the config in
`packages/decap-cms/dev-test/config.yml`, so you can exercise most of the CMS without any Git
provider.

`build:dev-test` builds every `dev-test/dist/*.js` bundle the served pages load (`decap-cms.js`,
`pnpm build:demo` builds the classic bundle used by the demo pages.

To run a single test file, pass a path filter to Vitest (from `packages/decap-cms/`):

```sh
cd packages/decap-cms
pnpm test src/core/lib/__tests__/registry.spec.ts
pnpm test -- -t "name pattern"
```

## Pull requests

1. Fork the repo and create a branch from `main`, the active development trunk.
2. If you have added code that should be tested, add tests. Tests are colocated in `__tests__/`
   directories as `*.spec.tsx` / `*.test.ts`.
3. Follow [Conventional Commits](https://www.conventionalcommits.org/); commitlint enforces this
   shape on the `commit-msg` hook (see `.husky/commit-msg` and `commitlint.config.cjs`) — a
   `type: subject` or `type(scope): subject` header, an allowed `type` (`feat`, `fix`, `docs`,
   `chore`, `refactor`, `test`, `perf`, ...), and a handful of casing/length rules from
   [`@commitlint/config-conventional`](https://github.com/conventional-changelog/commitlint/tree/master/%40commitlint/config-conventional),
   which is the only thing `commitlint.config.cjs` extends. Maintainers additionally expect an
   area-slug scope (`core`, `app`, `widget-richtext`, ...) and a `(DCMS-nnn)` ticket suffix in code
   review, but **neither is mechanically enforced by commitlint** (no `scope-enum` rule, no
   ticket-suffix rule) — treat them as house style flagged by reviewers, not a hard commit-msg gate.
4. Write the commit subject (or the PR title, which becomes the squash-merge subject) for people who
   run Decap sites: `feat`, `fix`, `perf` and breaking (`!`) subjects are copied into the package
   changelog and the GitHub release notes, and a `BREAKING CHANGE:` footer is quoted under them. Say
   what changes for a site owner and what they need to do; trailing ticket IDs are dropped, and
   internal file paths or private repo and service names belong in the commit body. Use `refactor`,
   `test`, `docs` or `chore` for changes users do not notice. See [Releasing](#releasing).
5. Run `pnpm test:ci` and make sure it passes.
6. A maintainer reviews and merges; PRs should be rebased on `main` before merge.

## Debugging against a real backend

`packages/decap-cms/dev-test/config.yml` drives the demo. To test a real Git backend, point the
`backend` section at your provider and repository:

```yaml
backend:
  name: github
  repo: owner-name/repo-name
```

Then rebuild the demo (`pnpm build:demo`) and reload http://localhost:5174.

## Releasing

v4 prereleases (`decap-cms` and `@decap/cli`, both 4.0.0-beta.N) are published from the `v4` branch
under the npm `next` dist-tag, by the `.github/workflows/release-v4.yml` workflow. Nobody publishes
from their own machine. The full process and the reasons for it are in
[releasing.md](docs/contributing/decisions/releasing.md).

1. A maintainer runs `pnpm release:version` (root `package.json`'s `release:version` script,
   `node scripts/release/version.mjs`) on an up-to-date `v4`, with `--dry-run` first to see the
   result. For each package that changed since its last release tag, it bumps the prerelease number
   and writes a `CHANGELOG.md` section from the commit subjects (see [Pull requests](#pull-requests)
   above), then commits `chore(release): publish`.
2. The maintainer reviews the new sections, amends the commit if needed, and pushes to `v4`.
   `pnpm release:plan` (`node scripts/release/plan.mjs --tag=next --require-prerelease`) lists what
   the workflow will release.
3. The push starts the release workflow, which builds, tests, packs and installs the tarballs the
   way a site would, then stages them on npm.
4. A release-team member approves the staged versions on npmjs.com with 2FA. The workflow then
   checks what npm serves, tags each version and drafts a GitHub prerelease from its changelog
   section, which a maintainer reads and publishes.

## License

By contributing, you agree that your contributions will be licensed under the
[MIT license](LICENSE).
