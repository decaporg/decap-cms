# decap-cms

## 4.0.0-beta.0

- The first beta of Decap CMS 4. Install it with `npm install decap-cms@next`, or load
  `https://cdn.jsdelivr.net/npm/decap-cms@next/dist/decap-cms.js` in `admin/index.html`.

  - **One package.** The `decap-cms-*` packages of Decap CMS 3 (`decap-cms-app`, `decap-cms-core`
    and every backend, widget and library package) are now subpath exports of `decap-cms`, for
    example `decap-cms/widgets/string` and `decap-cms/backends/github`. The root export is the app.
  - **A new UI foundation.** Dialogs, menus, popovers, selects and tabs are built on Base UI and
    shared across the app.
  - **Component slots.** Render your own components into named places in the UI without forking the
    CMS.

  Decap CMS 4 has breaking changes. Read
  [the list, with what to change](https://github.com/decaporg/decap-cms/blob/v4/docs/contributing/decisions/breaking-changes-v4-beta.md)
  before upgrading a Decap CMS 3 site.

  If you tried the `@laikacms/decap-cms` 4.x preview, switch to `decap-cms@next`: it is the same code
  under its final name.
