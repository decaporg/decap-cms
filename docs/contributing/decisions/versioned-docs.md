# Versioned docs

**Status: decided, pending a spike.** December 2026. The plan for versioning `/docs` on decapcms.org, moving the product docs into this repo, and reorganizing them. The decisions are recorded below; the Hugo module import and Pagefind still need a spike, and the [next steps](#next-steps) are at the end. It is out of scope of the release pipeline ([releasing.md](./releasing.md)), which it only touches in a few places.

## Goal

- **Product docs live in `decaporg/decap-cms`**, in `docs/` on each release line (`main` for v3, `v4` for v4). Docs change with the code, in the same PR, and branch and version with it.
- **The website stays in `decaporg/decap-website`.** It is much more than docs: home, features, Decap Turbo, blog, compare pages, legal, services. It pulls the docs from this repo at build time.
- **A version switcher on `/docs`.** Only the CMS docs are versioned; everything else on the site has one version.
- **`docs/` holds only product docs.** Internal docs move out of the repo; see [Internal docs](#internal-docs).
- **Docs that work for agents** as well as people, since more and more Decap sites are set up and extended by coding agents.

## Decided

Martin, December 2026:

1. **URLs.** Hugo's versions dimension: the default version at `/docs/...`, every other version at `/vN/docs/...` (today `/v4/docs/...`).
2. **Version names are majors**: `v3`, `v4`, later `v5`. More than two can be listed at once; v3 can stay in the switcher after v5 arrives.
3. **v3 docs move too**, now: from `decap-website/content/docs/` to `docs/` on `main`. The website keeps no CMS docs.
4. **v4 is developed on the `v4` branch of `decaporg/decap-cms`** (no longer in `laikacms/decap-cms`). Docs updates are part of the code PR.
5. **Docs are edited in Decap CMS from this repo.** The CMS config for the docs lives here, next to them, with open authoring, so anyone can propose a change as a PR. The website's CMS drops its docs collections and open authoring.
6. **v4 docs are `noindex`** until Martin opens them to search engines.
7. **Turbo docs split** by where the behavior lives: CMS-side Turbo docs versioned here, service docs at `/turbo/docs/` with one version (see [Turbo](#turbo)).
8. **The v4 docs get the new sidebar** below; URLs keep their flat slugs. The v3 docs move as they are.
9. **Docs ship in the npm package**, next to `skills/`. Not a priority.
10. **Search leaves Algolia for Pagefind**, with one search bar whose scope follows the page: on docs pages it searches the docs of the version being read, everywhere else the whole site. Its placeholder says which (Martin points at Cloudflare's sites as the model).
11. **Branches.** When v4 becomes `main`, v3 is cut as `3.x` (not `v3`, see [the spike](#for-the-spike)).
12. **Internal docs leave the repo**, as in [the table](#internal-docs). Private material goes to `decap-turbo` (private) for now; `decap-roadmap` may later become the overview repo for company strategy docs and issues.

## The plan

### In this repo

- `docs/` on `main` holds the v3 docs; `docs/` on `v4` the v4 docs. Paths mirror the URLs: `docs/intro.md` is `/docs/intro/`, `docs/widgets/richtext.md` is `/docs/widgets/richtext/`.
- **Moving v3 in.** Bring the website's `content/docs/` over with its history (`git filter-repo --path content/docs --path-rename content/docs:docs` on a clone of `decap-website`, then merge into `main` with `--allow-unrelated-histories`), so "last updated" dates and blame survive. The `turbo-*` pages stay behind (see [Turbo](#turbo)). Lerna runs in independent mode on `main` and builds each package's changelog from commits that touch that package, so the imported commits do not reach release notes.
- **Seeding v4.** `v4` records `main` as merged with `-s ours`, so `main`'s `docs/` does not flow into `v4`. Copy it once in its own commit, then update for v4 (one package, `richtext`, `@next` CDN URLs) and restructure it (see [Structure](#docs-structure)). Add the product pages already on `v4` (`editor-guide.md`, `community-widgets.md`, `core/slots.md`, `core/preview-path.md`) and a migration guide from the user-facing part of `breaking-changes-v4-beta.md`.
- **Sidebar sections** move from the website's `menus.yaml` into `docs/_index.md` front matter (identifier, name, order), so each version has its own; Hugo shares config menus across versions. Pages keep pointing at a section with `group`.
- **Front matter** as on the website today: `title`, `description`, `group`, `weight`, `aliases`. No `lastmod`; it comes from Git.
- **Links** between docs pages are relative `.md` links, which work on GitHub and resolve per version on the site. Links to the rest of the site are full URLs (`https://decapcms.org/blog/...`).
- **Images** go in `docs/img/`, linked by their path relative to the page file (`img/shot.png` from `docs/intro.md`), which is right on GitHub and is the CMS's media folder. A small image render hook on the website resolves that path to the published file.
- **Shortcodes** stay few (`template-card`, `pagination-nav`, `releases-info` today); they show as text on GitHub and in the `.md` copies.
- **`docs/admin/`** holds the docs CMS (`config.yml`, `index.html`); see [Editing in Decap CMS](#editing-in-decap-cms).
- **`context7.json`** on `main` points Context7 at `packages`; point it at `docs` instead.

### In decap-website

- `hugo.toml`: versions `v3` (default) and `v4`; the import `github.com/decaporg/decap-cms` twice, once for `main` and once for `v4`, each mounting `docs` (without `admin/`) to `content/docs` for its version; the site's own content mounted for v3 and complemented into v4 for the non-docs pages. A later v5 is one more import and one more version.
- `content/docs/` is deleted after the move, and the `docs_*` collections, the Docs Sections setting and `open_authoring` leave `static/admin/config.yml`. The website's CMS keeps the blog and the other site pages, for the team.
- Docs layout: the switcher from `.Rotate "version"`; a banner on versions that are not the default ("v4 beta docs" now, "v3 docs, v4 is current" after 4.0.0); the sidebar reads its sections from the version's `docs/_index.md`.
- **noindex**: pages of versions listed in a param (`noindexVersions = ['v4']`) get `<meta name="robots" content="noindex">` and stay out of the sitemap. Opening v4 is removing it from the list.
- The v4 site renders a home page at `/v4/`: redirect it to `/v4/docs/intro/`, or don't render it.
- `llms.txt`, `llms-full.txt` and the `.md` copies come per version (`/llms.txt`, `/v4/llms.txt`), as each version is its own site. The `.md` copies start with a line naming the version.
- **Search with Pagefind** instead of Algolia DocSearch (legacy `docsearch.js` 2.5.2, crawled from production). Pagefind runs after Hugo in the build and writes static indexes: no crawler, no third-party service, and search works in deploy previews too. One search bar in the header, scoped by where the reader is:

  | Page                                                | Searches                                                                                       | Placeholder           |
  | --------------------------------------------------- | ---------------------------------------------------------------------------------------------- | --------------------- |
  | CMS docs of a version (`/docs/...`, `/v4/docs/...`) | That version's CMS docs                                                                        | "Search the v4 docs"  |
  | Anywhere else                                       | The whole site: pages, blog, compare pages, Turbo docs and the CMS docs of the default version | "Search decapcms.org" |

  - The build writes one index per scope (Pagefind's `--glob` picks the files): the whole site without the `/vN/` versions, so a query does not return the same page once per version, and each version's CMS docs.
  - Turbo docs pages use the site search for now, since readers may not know where CMS docs end and Turbo docs begin. Revisit (a Turbo scope, or CMS docs that also find Turbo pages) once there is real use to look at.
  - The header partial picks the index and the placeholder from the page (its section and version) and passes them to the search component (`bundle-path`).
  - Docs pages mark their article as the indexed body (`data-pagefind-body`), so the sidebar and header do not end up in results; `data-pagefind-weight` can rank docs above blog posts in the site search.

### Editing in Decap CMS

The docs CMS lives in this repo, in `docs/admin/` on each line, so its config changes with the docs it edits:

- `config.yml`: `backend: { name: github, repo: decaporg/decap-cms, branch: main, open_authoring: true }` (`v4` on the v4 line), collections over `docs/` grouped by section as today, a file collection for the sections in `docs/_index.md`, `media_folder: docs/img`. With open authoring, a visitor's change lands as a PR from their fork, reviewed like any other.
- `index.html` loads the CMS of that line from the CDN: `decap-cms@^3` on `main`, `decap-cms@next` on `v4`, so the v4 docs are edited with the v4 beta. It loads the website's preview templates and editor components from `/admin/`, which stay in `decap-website` because they render the site's look.
- The website mounts `docs/admin/` from each import as static files at the version's docs URL: `/docs/admin/` (v3) and `/v4/docs/admin/` (v4). The Edit link on a docs page opens the entry there; a "Suggest a change on GitHub" link opens GitHub's editor as an alternative.

### Freshness and deploys

- The website follows the head of each line, not release tags. Docs fixes go live when merged; docs for a merged feature can appear a few days before the release that ships it, so new options say which version added them ("Added in 4.0.0-beta.3").
- A workflow on `main` and `v4`, on push touching `docs/**`, calls the `decap-www` build hook (the hook URL as a repository secret; `.github/` is gated). The website's daily scheduled build catches anything missed.

### Contributors

- A PR that changes behavior updates `docs/` in the same PR, on the branch it targets.
- **Preview.** A Netlify site on this repo (say `decap-docs-preview`) builds deploy previews only when `docs/` changed (Netlify `ignore` command): clone `decap-website`, point the import for the PR's base branch at the PR checkout with `HUGO_MODULE_REPLACEMENTS`, run Hugo. Configure it in the Netlify UI: `main` already has a root `netlify.toml` for another site.
- **Local.** Clone `decap-website` next to this repo and run `HUGO_MODULE_REPLACEMENTS="github.com/decaporg/decap-cms -> $PWD/../decap-cms" hugo server`.

### At 4.0.0, and v5

- v4 becomes `main` and v3 is cut as `3.x`. The website's imports follow: v3 from `3.x`, v4 from `main`.
- `defaultContentVersion = 'v4'`: v4 serves `/docs/...`, v3 moves to `/v3/docs/...`, and the docs CMS mounts move with them. Redirect `/v4/docs/*` to `/docs/:splat` (301).
- v3 URLs with no v4 page: an alias on the v4 replacement, or a redirect to `/v3/docs/...`.
- For v5: add an import and a version; v3 stays listed as long as we want it. Cut v4 as `4.x`.

## Docs structure

The docs have grown to 66 pages in twelve sidebar groups, mixing a tutorial split over five pages, reference, framework guides, contributor docs and a second product (Turbo). The v4 docs are reorganized while they are rewritten anyway; the v3 docs move as they are.

### Turbo

Turbo pages are two kinds of docs, and they split along where the behavior lives:

- **What the CMS does with Turbo**: the `turbo-github` and `turbo-gitlab` backends, their `config.yml` options, deploy status in the editor, the CLI. That code is in this repo, so these docs are too, versioned with the CMS. One "Decap Turbo" page under Backends, plus a line in the feature pages that need Turbo.
- **What the service does**: account, dashboard, organizations and roles, connecting a site, billing, how it works, troubleshooting. Turbo is one live service, so these docs have one version, at `/turbo/docs/`, with their own sidebar and `llms.txt` section. They stay in `decap-website` for now. Moving them to `decap-turbo` later follows the same "docs with code" rule, but needs a read token for the private repo in the website build.
- **Version ties** become data, not versions: a Turbo page names the CMS versions it needs in front matter (`requires: { decap-cms: '>=3.17.0' }`), shown as a badge and collected on one compatibility page.

The CMS sidebar loses the Turbo group; the docs header links to Turbo docs.

### Sidebar for v4

Grouped by what the reader is doing ([Diátaxis](https://diataxis.fr/): learn, do, look up, understand). URLs keep their current flat slugs: regrouping only changes the sidebar, so the switcher keeps working page for page across versions and old `/docs/<slug>/` links still land after 4.0.0.

| Section         | Pages (current pages in brackets)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Get started** | What is Decap CMS (`intro`); Quick start, one page from install to first entry, ending with a check that it works (`basic-steps`, `install-decap-cms`, `configure-decap-cms`, `access-your-content`); Start from a template; Choose a backend (`choosing-a-backend`, `backends-overview`); Use Decap with an AI agent (`working-with-ai`)                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| **Guides**      | Frameworks (Hugo, Next.js, Nuxt, SvelteKit, Astro and Eleventy (both missing), Jekyll, Docusaurus, VitePress, Gatsby; retire Gridsome and Middleman); Backends (GitHub, GitLab, Gitea/Forgejo, Bitbucket, Azure, Decap Turbo, Git Gateway (deprecated), OAuth clients, local development with `decap-server`, test backend); Content modeling (folder, file and nested collections, i18n, variable types, dynamic defaults, summary strings); Media (Cloudinary, Uploadcare, S3 and Bunny (missing), large media); Publishing (editorial workflow, open authoring, deploy previews, notes, deploy status); Customize (preview templates, editor components, custom widgets, slots, events, manual initialization, custom mount); Upgrade (releases and updating, v3 to v4) |
| **Reference**   | `config.yml` (every option); Widgets (one page each); Backends (options per backend); JavaScript API (`CMS.register*`, events, slots); CLI; UI locales                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| **Concepts**    | How Decap works (`architecture`, the user-facing half); Content model (collections, entries, fields, widgets); Authentication and security                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| **For editors** | Editor guide (`editor-guide`), later split by task                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| **Ecosystem**   | Templates and examples (`examples`); Community widgets (`community-widgets`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| **Contribute**  | Contributor guide; Repo architecture (from `restructure.md` and `architecture.md` here); Writing docs (style guide, how the docs are built and versioned, the docs CMS); Releasing, the public part                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |

### Docs that work for agents

An agent reads raw Markdown, follows steps literally, and cannot see what a screenshot or a tab hides. What helps it helps people too:

1. **Markdown is the product.** Every page reads well raw: on GitHub, as the `.md` copy, in `llms-full.txt`, in `node_modules`. No content only in images, tabs or scripts.
2. **One page, one job.** Each page opens with who it is for and what you have at the end, lists prerequisites, and ends with a check the reader (or agent) can run.
3. **The version is always visible**: in the URL, the banner, the first line of the `.md` copy, and "Added in" notes on options.
4. **Reference generated from the source of truth.** `config.yml` reference from `packages/decap-cms/schema/config.schema.json`, widget options from widget schemas, CLI reference from its command definitions. The same schema serves editors' IDE validation and agents checking a config, so docs and validation cannot drift.
5. **Tested examples.** CI validates every `config.yml` snippet against the schema.
6. **Error messages are searchable.** Troubleshooting sections quote the exact error text the CMS shows; agents search by it.
7. **Skills and docs link both ways.** `packages/decap-cms/skills/` (how to do a task) points at docs pages (what things are), and both change in the same PR.
8. **Entry points for agents**: `/llms.txt` per version, `.md` per page, Context7 on `docs/`, version-matched docs in the npm package, and an `AGENTS.md` snippet from `@decap/cli` that points at them.

## Internal docs

What is on `v4` today, and where it goes:

| Now                                                                                                    | Goes to                                                                                                                                                                                     |
| ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `docs/contributing/decisions/restructure.md`, `docs/contributing/decisions/architecture.md`            | Public part: Contribute > Repo architecture in `docs/` (versioned, since v3 and v4 are built differently). Rationale beyond that: `decap-turbo`                                             |
| `docs/contributing/decisions/breaking-changes-v4-beta.md`                                              | Migration guide in `docs/` (Upgrade > v3 to v4); the decision log to `decap-turbo`                                                                                                          |
| `docs/contributing/decisions/entry-type-redesign.md`                                                   | Public API notes (`lib/domain`, `lib/backend`) to Reference for backend authors; the design record to `decap-turbo`                                                                         |
| `docs/contributing/decisions/releasing.md`                                                             | Public part (commit subjects become release notes) is already in `AGENTS.md` and goes to Contribute > Releasing; the runbook (trusted publishers, release team, approvals) to `decap-turbo` |
| `docs/contributing/decisions/versioned-docs.md` (this page)                                            | `decap-turbo` once decided; the outcome becomes Contribute > Writing docs                                                                                                                   |
| `docs/contributing/learnings/tech-debt.md`                                                             | GitHub issues here, one per item, so contributors can pick them up                                                                                                                          |
| `docs/contributing/learnings/dcb-001-pnpm-install.md`                                                  | `decap-turbo` archive                                                                                                                                                                       |
| `docs/contributing/index.md`                                                                           | Deleted                                                                                                                                                                                     |
| `UPSTREAM-SYNC.md` (repo root), the ledger of v3 fixes ported to v4                                    | `decap-turbo`, while both lines are maintained; the `Ported-from:` trailers keep the public trace                                                                                           |
| `docs/announcements/v4-beta.md`                                                                        | `decap-turbo/docs/marketing/`, next to the other announcements; then the blog                                                                                                               |
| `docs/editor-guide.md`, `docs/community-widgets.md`, `docs/core/slots.md`, `docs/core/preview-path.md` | Stay: v4 docs pages (slots and preview_path rewritten for site owners; they cite source paths)                                                                                              |

In `decap-turbo`, a folder such as `docs/decap-cms/` keeps CMS material apart from Turbo's own.

What stays at the repo root is public and for contributors: `README.md`, `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`, `AGENTS.md` and `CLAUDE.md`, and `.claude/skills/`.

**Agent instructions stay in the repo.** `AGENTS.md` (and `CLAUDE.md` importing it) is how any contributor's agent learns to work here, so it stays public and holds only public guidance: commands, layout, conventions, gated paths. Its "Other docs" section points at `docs/` (Contribute) instead of `docs/contributing/`. Internal agent context (team tools, plans) lives in `decap-turbo`'s `CLAUDE.md` and personal config, as it does today. The gated list names `restructure.md` and `breaking-changes-v4-beta.md`, so moving them needs Sem's approval and an `AGENTS.md` update in the same change.

## Docs in the npm package

Decided: ship `docs/` (Markdown only, without `admin/`) in the `decap-cms` tarball, next to `skills/`, as Next.js does since 16.2 (`node_modules/next/dist/docs/`). Not a priority. It needs a copy step at pack time (on both lines `docs/` sits outside the package folder) and `docs` in `files`; `package.json` is gated.

Pros:

- Agents read the docs of the installed version, offline, instead of whatever version a search or their training returns. Sites pinned to an old version get their docs.
- Pairs with `skills/`, which already ship: a skill can link to a docs file by relative path.
- `@decap/cli` could write an `AGENTS.md` snippet pointing at `node_modules/decap-cms/docs/`, as `create-next-app` does.
- jsDelivr and unpkg then serve the docs of every exact version (`decap-cms@4.0.0/docs/...`), a free per-patch archive.

Cons:

- Sites that load Decap from a CDN `<script>` tag (a large share) have no `node_modules`; for them `llms.txt` on the site is what counts.
- The packaged copy freezes at release; docs fixes reach it with the next release, so it can be behind the website.
- Front matter and shortcodes are Hugo-specific noise for an agent reading the raw files.
- Some package size (Markdown only: hundreds of KB; images excluded).

## How it works in Hugo

### Tested with Hugo 0.169 (the website's version)

A throwaway site with v3 docs in `content/docs/` and v4 docs mounted from another folder:

```toml
defaultContentVersion = 'v3'
[versions.v3]
weight = 2
[versions.v4]
weight = 1

[[module.mounts]] # v3 docs
source = 'content'
target = 'content'
[module.mounts.sites.matrix]
versions = ['v3']
[[module.mounts]] # v4 docs
source = 'docs-v4'
target = 'content/docs'
[module.mounts.sites.matrix]
versions = ['v4']
```

- **URLs.** The default version is at the root (`/docs/intro/`); every other version gets a prefix for the whole site, like a language (`/v4/docs/intro/`, plus `/v4/index.html`).
- **Switcher.** `{{ range .Rotate "version" }}` returns the same page in each version that has it (`/v4/docs/intro/`, `/docs/intro/`). A page missing from a version is left out, so the switcher falls back to that version's docs home.
- **Per-version sites.** In the v4 site, `site.RegularPages` holds only v4 pages, so the sidebar, `llms.txt` and the `.md` copies are per version without template changes. Config menus are shared across versions, hence the sections in `docs/_index.md`.
- **Shared pages.** `sites.complements` puts the v3 site's pages (blog, Turbo) into the v4 site's collections without writing them under `/v4/`. Scope it to non-docs content, or v3-only docs pages show up in the v4 sidebar.
- **Links.** With the embedded link render hook (`markup.goldmark.renderHooks.link.useEmbedded`; `always` tested on 0.169, the default `fallback` from 0.171 behaves the same while the site has no custom link hook), `[backends](backends.md)` on a v4 page renders as `/v4/docs/backends/`, and `[richtext](widgets/richtext.md)` as `/v4/docs/widgets/richtext/`.
- **Images.** `![x](img/shot.png)` from `intro.md` is published (`/v4/docs/img/shot.png`) but the link stays relative to the page URL, so it breaks; hence the image render hook.

### Documented, not tested (no Go in the container)

From [gohugo.io](https://gohugo.io/hugo-modules/use-modules/):

- **`module.imports.version`** (0.150) pins an import to a version query: a semver tag, a branch or a commit. "You can import the same module more than once, pinning each import to a different version and mounting each version to a different location."
- The build needs **Go and Git**; Netlify's build image has both.
- **Last updated.** Hugo reads commit metadata for files provided by modules (0.157), so "last updated" keeps working. It is nil when the module is vendored or replaced, which only affects local dev and previews.
- **Local dev.** `HUGO_MODULE_REPLACEMENTS` points the import at a local checkout, and `hugo server` watches it.
- **Download size.** A module is the whole repo tree at that commit (about 50 MB for `main` and for `v4`). Hugo caches semver versions; a branch or commit is fetched each build, so two lines mean two downloads.

### For the spike

- **Branch names that look like versions.** Hugo hands the import's `version` to Go, and Go reads `v4` as "the newest `v4.x.y` tag", not as the branch named `v4`. This repo has no such tags (they are `decap-cms@4.0.0-beta.0`), so the import would find nothing. `main` and `3.x` don't look like versions and work by name; that is why v3 is cut as `3.x`. For `v4`, until it becomes `main`: the website build resolves the branch head (`git ls-remote https://github.com/decaporg/decap-cms refs/heads/v4`) and pins that commit, so builds still follow the branch. Verify that Go behaves this way before building the workaround.
- **Proxy lag.** `proxy.golang.org` caches branch lookups for a while; set `GONOPROXY=github.com/decaporg/*` (or `GOPROXY=direct`) so a build sees the latest commit.
- **GitInfo cost.** How Hugo gets history for module files and what it adds to build time, for two lines.
- **Fallback if modules don't fit.** The Netlify build command clones each branch (blobless, for history) into a gitignored folder and plain mounts pick them up. No Go, but "last updated" then needs a generated data file.
- **Pagefind**: the size of the indexes, and the search UI in the site's styles.

## What similar projects do

Checked December 2026. Most projects with a separate marketing site keep docs in the code repo and have the site pull them:

| Project                                                                                | Docs live in                       | How the site gets them                                                                                       | Versions                                                                                                      |
| -------------------------------------------------------------------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| [Grafana](https://grafana.com/docs/writers-toolkit/review/test-documentation-changes/) | `grafana/grafana`, `docs/sources/` | Synced into the (Hugo) website repo                                                                          | `main` to `/docs/grafana/next/`, release branch to `/latest/`; PR deploy previews for `docs/sources/` changes |
| [Nuxt](https://github.com/nuxt/nuxt.com)                                               | `nuxt/nuxt`                        | `nuxt.com` clones it; `NUXT_V4_PATH` points at a local checkout                                              | `/docs/3.x/`, `/docs/4.x/` by branch (`main` is 5.x); PR previews at `/pull/:repo/:number`                    |
| [Storybook](https://github.com/storybookjs/web)                                        | `storybookjs/storybook`, `docs/`   | `sync-docs.ts` copies from a checkout (`SB_DOCS_PATH`, default `../storybook`) into `content/docs/<version>` | `/docs/9/`, `/docs/8/`; version list from npm dist-tags                                                       |
| [Payload](https://github.com/payloadcms/payload/blob/main/CONTRIBUTING.md)             | `payloadcms/payload`, `docs/`      | The website reads them and "periodically" deploys                                                            | `/docs/beta` for prereleases                                                                                  |
| [React Router](https://github.com/remix-run/react-router-website)                      | `remix-run/react-router`, `docs/`  | Fetched from GitHub; a local checkout (`../react-router`) for dev                                            | Version dropdown                                                                                              |
| [OpenTelemetry](https://opentelemetry.io/docs/contributing/development/)               | Spec repos                         | Git submodules pinned to tags, mounted with Hugo mounts                                                      | Pinned per spec version                                                                                       |
| [Next.js](https://nextjs.org/docs/app/guides/ai-agents)                                | `vercel/next.js`, `docs/`          | Private website                                                                                              | Also ships the docs in the npm package since 16.2, for coding agents                                          |

Astro (a subdomain per major) and Vite (a separate deploy per branch) version by deploy instead.

## Next steps

1. **Spike** in a `decap-website` branch: import `main` and `v4` as Hugo modules, versions config, "last updated" for module files, build time, the `v4` branch name, Pagefind with a scope per section. The fallback (clone in the build) is ready if modules don't fit.
2. **Approvals from Sem** for gated paths: the `.github/` workflow that calls the build hook (on `main` and `v4`), moving `restructure.md` and `breaking-changes-v4-beta.md` with the `AGENTS.md` update, and later `package.json` for docs in the tarball.
3. **v3**: move `content/docs/` into `main` with history, add the docs CMS (`docs/admin/`), switch the website to the import, drop its docs collections and open authoring, add the preview site.
4. **v4**: seed `docs/` on `v4`, restructure it into the new sidebar, add its docs CMS, publish at `/v4/docs/` with `noindex`.
5. **Turbo docs** to `/turbo/docs/` on the website, with `requires` badges.
6. **Search**: Pagefind replaces Algolia.
7. **Internal docs** out of the repo, per the table; this page goes to `decap-turbo` and its public outcome becomes Contribute > Writing docs.
