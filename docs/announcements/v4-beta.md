# Draft: Announcing the Decap CMS v4 beta

> Status: draft for review. Nothing here has been published. Placeholders are marked `TODO`. The
> long version is for the blog and the GitHub release; short versions for Discussions and social
> posts are at the end.

---

## Decap CMS v4 is in beta

Today we are opening the beta of Decap CMS v4, the next major version of the Git-based CMS for
static sites. Your content still lives in your repository and every save is still a commit. What
changes is everything around it: the package, the UI underneath, and how you extend it.

The beta is the first of seven releases on the v4 roadmap, running from November 2026 to May 2027.
It is ready for you to try on a real site, and we want your feedback before the stable release.

### What is in the beta

**One package.** The former `decap-cms-*` packages are now a single `decap-cms` package. Every part
(backends, widgets, the core engine, UI primitives) is a subpath export, and heavy dependencies such
as the GraphQL client and Uploadcare are optional peers, so you only install what your build uses.

**A new UI foundation.** Interactive components (dialogs, menus, popovers, selects, tabs) are built
on [Base UI](https://base-ui.com) and shared across the app, which makes them consistent and
accessible by default.

**Component slots.** You can render your own components into named places in the UI (the collection
header, sidebar and controls, entry cards, empty states, workflow cards) without forking the CMS.
See the [slots reference](../core/slots.md).

**Also new since v3:** Forgejo support, a notes pane for discussing entries with your team, Git LFS
on GitHub, deploy status for Decap Turbo sites, and a long list of fixes ported from Decap CMS 3.x.

### Try it

```sh
npm install decap-cms@next
```

Or from a CDN, in `admin/index.html`:

```html
<script src="https://cdn.jsdelivr.net/npm/decap-cms@next/dist/decap-cms.js"></script>
```

`next` always points at the newest v4 beta or release candidate, so these stay the same for the
whole beta. To pin one release, use its version instead, for example `decap-cms@4.0.0-beta.0`. A
range such as `decap-cms@4` does not match a beta and will not load anything until 4.0.0.

For the local proxy, use the CLI from the same line: `npx @decap/cli@next dev`.

If you tried the `@laikacms/decap-cms` preview, switch to `decap-cms@next`: it is the same code
under its final name.

### Before you upgrade

v4 has breaking changes. The ones most sites will notice:

- Values passed to your code are plain objects and arrays; Immutable.js is gone.
- The `markdown` widget is now `richtext` (`markdown` still works as an alias).
- Nothing registers itself on import: widgets, backends and editor components are registered
  explicitly.
- `window.createClass` and the `PropTypes` default exports are removed.

The full list, with what to change, is in
[breaking-changes-v4-beta.md](../contributing/decisions/breaking-changes-v4-beta.md). Migration
guides for common setups are planned for the last release on the roadmap.

### What comes next

| Release           | Dates                | Focus                                                         |
| ----------------- | -------------------- | ------------------------------------------------------------- |
| 1. Foundations    | 2 Nov - 29 Nov 2026  | This beta: the new package, Base UI, slots                    |
| 2. Ease of use    | 30 Nov - 27 Dec 2026 | Role-based access, clearer session expiry                     |
| 3. Core update    | 28 Dec - 24 Jan 2027 | Dark mode, custom themes, keyboard navigation, extensions     |
| 4. AI             | 25 Jan - 21 Feb 2027 | AI translation, assistant, image generation                   |
| 5. Back to basics | 22 Feb - 21 Mar 2027 | Media library, folder browsing, scheduled publishing, locking |
| 6. Marketplaces   | 22 Mar - 18 Apr 2027 | Marketplace and official backends                             |
| 7. Scale-out      | 19 Apr - 16 May 2027 | Decap CLI, starter templates, migration guides                |

TODO: link the public roadmap project.

### Tell us how it goes

The beta is for finding what breaks. Please open an issue for bugs (TODO: link, with a `v4-beta`
label) and start a discussion for questions and ideas (TODO: link). If you run Decap on a real site,
we would especially like to hear how the upgrade went.

Thank you to everyone who has contributed to Decap CMS over the years; v4 stands on that work.

---

## Short version (GitHub Discussions / newsletter)

**Decap CMS v4 beta is out.** One `decap-cms` package with subpath exports, a new Base UI
foundation, and component slots for customizing the UI without forking. Install
`decap-cms@4.0.0-beta.0`, read the breaking changes (TODO: link) and tell us what breaks (TODO:
link). This is release 1 of 7; stable v4 lands in May 2027.

## Social post

Decap CMS v4 beta is here: one package, a new accessible UI foundation, and component slots. Try it
and tell us what breaks. TODO: link
