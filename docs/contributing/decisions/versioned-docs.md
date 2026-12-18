# Versioned docs: a brief

**Status: open, nothing decided.** A starting point for whoever designs docs versioning for v4. It
is out of scope of the release pipeline ([releasing.md](./releasing.md)); this page only records the
idea, the current state and where the two meet.

## The idea

Martin, December 2026:

- Only `/docs` on decapcms.org is versioned. Everything else (home, features, Decap Turbo, blog,
  legal, services, compare pages) stays a single version.
- For v4, the CMS docs move back into this repo. `decaporg/decap-website` becomes the shell: layout,
  build, marketing, legal, blog and everything that is not CMS docs.

## What exists today

In `decap-website`:

- Hugo (0.169), deployed by the Netlify site `decap-www` (decapcms.org) from its own `main`.
- `content/docs/`: 66 pages plus `widgets/`, one version (Decap CMS 3). Ten are Decap Turbo pages
  (`turbo-*`): product docs that do not follow CMS versions.
- Front matter `group` and `weight` build the sidebar; pages carry `aliases` and `description`.
- `enableGitInfo`: a page's "last updated" date is its last commit in `decap-website`. Check how
  that behaves for pages that come from another repo.
- Agent-readable outputs: `/llms.txt`, `/llms-full.txt` and a `.md` copy of every docs page.
- Version-specific content: `releases.md` tells readers to update `decap-cms-app`, the
  `releases-info` shortcode shows `decap-cms-app`'s npm `latest` and the latest GitHub release, and
  14 docs pages embed unpkg or jsDelivr URLs.

In this repo: `docs/` holds contributor docs, `editor-guide.md`, `community-widgets.md`, notes in
`docs/core/` and the v4 announcement. `packages/decap-cms/skills/` already ships agent skills inside
the npm package.

## Where it meets npm publishing

The release pipeline does not have to change for docs, but three parts of it line up:

1. **Versions.** The doc versions people need are the npm dist-tags: `latest` (3.x today, 4.x after
   GA) and `next` (v4 prereleases); after 4.0.0, 3.x gets a `v3` tag. A version switcher can read
   them from the registry at build time, as the website's `stats/npm` partials already do.
2. **A trigger.** The release workflow knows when a version is public (its `verify` step). One more
   step can call a Netlify build hook for `decap-www`, so the `next` docs rebuild when a beta ships.
   That needs the hook URL as a repository secret and a workflow change (`.github/` is gated).
3. **A source the website can read per version**, which is the real choice:
   - Docs inside the npm tarball (`decap-cms/docs/`, next to `skills/`). Each version's docs are
     fixed by npm, fetchable from jsDelivr (`decap-cms@next/docs/...`), and agents read the docs of
     the installed version in `node_modules`. A docs fix then waits for the next release.
   - Hugo Modules mounting this repo's `docs/` at a ref. They need Go and Go-style tags (`vX.Y.Z`,
     or `docs/vX.Y.Z` for a subfolder); release tags here are `decap-cms@X.Y.Z`, so it would pin
     commits or add tags.
   - A shallow clone of a branch in the Netlify build (`git clone --depth 1 --branch v4`). Simplest,
     and docs fixes go live at once, but "the docs of 4.0.0-beta.3" is whatever the branch says now.

   In short: docs that match the published version (tarball or tags) or docs that can be fixed at
   any time (branch).

## What similar projects do

Checked December 2026: Payload serves prerelease docs at `/docs/beta`, Storybook at `/docs/next`
(its npm tag is also `next`), Astro on a subdomain per major (`v6.docs.astro.build`), Vite on a
separate deploy of its main branch (`main.vite.dev`).

## Open questions

- URL scheme: `/docs/` for latest plus `/docs/next/` (one site, one search index) or a subdomain per
  major (independent builds).
- Which pages are versioned: CMS docs yes; Turbo pages, `releases.md` and the examples?
- Search, `llms.txt` and canonical URLs per version, so search engines do not index the same page
  twice.
- After 4.0.0: are the v3 docs frozen at `/docs/v3/`, or still edited from `main`?
- Redirects for pages renamed or dropped between versions.
