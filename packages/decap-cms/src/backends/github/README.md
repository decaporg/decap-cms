# GitHub backend

An abstraction layer between the CMS and the [GitHub REST API](https://docs.github.com/en/rest)
(and, optionally, the [GitHub GraphQL API](https://docs.github.com/en/graphql)).

## Code structure

`implementation.tsx` - `Implementation` for the file management system, based on `API`. With
[Editorial Workflow](https://www.decapcms.org/docs/beta-features/#gitlab-and-bitbucket-editorial-workflow-support)
uses pull request labels to track unpublished entries statuses. Also implements
[Open Authoring](https://www.decapcms.org/docs/open-authoring/), which forks the repo for
contributors without direct write access.

`API.tsx` - A wrapper for the GitHub REST API.

`GraphQLAPI.tsx` - An optional GraphQL-backed variant of the API, used when `use_graphql` is enabled
(see below). Wired up via the separate `decap-cms/backends/github/graphql` entry point (which calls
`registerGraphQLAPI`) so the GraphQL client libraries stay optional peer dependencies.

`AuthenticationPage.tsx` - A component that facilitates OAuth and implicit authentication.

Look at tests or types for more info.

## `backend:` config keys

Beyond `name`, `repo` and `branch`, the `backend:` block also supports the following options:

| Key                | Type    | Default                                                       | Description                                                                                                                                                                                                                                                                                                                     |
| ------------------ | ------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `open_authoring`   | boolean | `false`                                                       | Enables [Open Authoring](https://www.decapcms.org/docs/open-authoring/): contributors without write access to `repo` work against a fork instead. Requires `publish_mode: editorial_workflow` — the constructor throws `'backend.open_authoring is true but publish_mode is not set to editorial_workflow.'` if that's not set. |
| `always_fork`      | boolean | `false`                                                       | Only relevant when `open_authoring` is `true`. Normally, Open Authoring skips forking for users who already have write access to `repo` (they're treated as origin maintainers). When `true`, `authenticateWithFork()` always forks instead, even for maintainers.                                                              |
| `api_root`         | string  | `'https://api.github.com'`                                    | Base URL for the GitHub REST API. Override for GitHub Enterprise Server instances (e.g. `https://github.example.com/api/v3`).                                                                                                                                                                                                   |
| `base_url`         | string  | `'https://api.netlify.com'`                                   | Base URL of the OAuth endpoint used by the login popup (`NetlifyAuthenticator`, i.e. the self-hosted `git-gateway`/OAuth proxy). Also passed through to the underlying `API`/`GraphQLAPI` client, though it is not currently read there. Unrelated to `api_root`, which is the GitHub REST API endpoint itself.                 |
| `auth_type`        | string  | unset                                                         | `gateway` signs editors in through a Decap sign-in gateway at `base_url` instead of Netlify's OAuth provider, and keeps expiring GitHub App tokens fresh. See [Sign in through a gateway](#sign-in-through-a-gateway).                                                                                                          |
| `auth_scope`       | string  | `'repo'` (or `'public_repo'` when `open_authoring` is `true`) | OAuth scope requested during login. Read by `AuthenticationPage.tsx`, not `implementation.tsx`.                                                                                                                                                                                                                                 |
| `squash_merges`    | boolean | `false`                                                       | When `true`, pull requests created for the editorial workflow are merged with the `squash` merge method instead of a merge commit.                                                                                                                                                                                              |
| `cms_label_prefix` | string  | `''`                                                          | Prefix added to the pull request labels the CMS uses to track editorial workflow status.                                                                                                                                                                                                                                        |
| `use_graphql`      | boolean | `false`                                                       | When `true`, the backend reads/writes through GitHub's GraphQL API instead of the REST API. Requires importing `decap-cms/backends/github/graphql` (which calls `registerGraphQLAPI`) and installing its optional GraphQL peer dependencies — `authenticate()` throws otherwise.                                                |
| `preview_context`  | string  | `''`                                                          | Context string used to look up the deploy preview status/link shown in the editorial workflow, matched against commit statuses on the pull request.                                                                                                                                                                             |
| `large_media_url`  | string  | `https://github.com/{repo}.git/info/lfs`                      | Base URL of the Git LFS batch endpoint. Override for GitHub Enterprise Server or a separately hosted LFS server. See [Git LFS](#git-lfs) below.                                                                                                                                                                                 |

## Sign in through a gateway

The login button opens a popup on an OAuth provider that hands the token back with `postMessage`. By
default that provider is Netlify's (`base_url: https://api.netlify.com`). With `auth_type: gateway`
it is a Decap sign-in gateway instead: the reference implementation is
[`@decap/auth-gateway`](../../../../auth-gateway/README.md), which you can run yourself, and the
same protocol is what a hosted gateway (Laika Cloud, Decap Turbo) serves.

```yaml
backend:
  name: github
  repo: owner/site
  auth_type: gateway
  base_url: https://auth.example.com
```

What changes with `auth_type: gateway`:

- `base_url` is required: the backend throws at startup without it.
- The popup is sent `site_id` = `site_domain` if set, else the host the CMS runs on (`localhost`
  included). Netlify's provider gets `demo.decapcms.org` for localhost instead; a gateway decides
  per site which origins may receive a token, so it needs the real one.
- Expiring tokens are supported. A gateway backed by a GitHub App returns a user token that lasts
  eight hours, with a refresh token. The backend stores the expiry, refreshes the token five minutes
  before it runs out (through `POST <base_url>/auth/refresh`, once for any number of concurrent
  requests), stores the rotated pair so a reload or another tab picks it up, and adopts a pair
  another tab already rotated instead of spending a refresh token twice. If the gateway refuses the
  refresh token the session ends and the editor is asked to log in again; if the gateway cannot be
  reached the refresh is retried on the next request. A GitHub OAuth App's token does not expire and
  is used as is.
- The popup protocol is the one `NetlifyAuthenticator` already speaks, so `auth_endpoint`,
  `auth_scope` and `open_authoring` work as before.

For every backend that uses `NetlifyAuthenticator`, the popup's messages are only accepted from the
popup window it opened (not just from its origin), and a refused token refresh rejects instead of
resolving without a token.

## Git LFS

Media tracked by [Git LFS](https://git-lfs.com/) is handled transparently, so an editor uploading a
`.psd` to an LFS-tracked path gets LFS behavior without configuring anything in the CMS.

On first use the backend reads `.gitattributes` from the repo and collects every pattern marked
`filter=lfs diff=lfs merge=lfs`. If there are none (or the file doesn't exist), LFS support stays
off and every path below short-circuits, so repos that don't use LFS pay nothing but one cached 404.

When it is on:

- **Upload** - `persistMedia` and `persistEntry` upload the real bytes through the LFS batch API and
  commit a pointer file in their place, for assets whose path matches a tracked pattern.
- **Download** - unlike GitLab's raw-content API, GitHub's contents/blobs API hands back the raw
  pointer text rather than resolving it. So every media read goes through a wrapper that detects a
  pointer file (small, and starting with the LFS version line) and swaps in the real object bytes
  fetched from the batch endpoint. A resolve failure degrades to the pointer blob and logs, rather
  than failing the surrounding entry load.

Auth reuses the backend's own token, so no separate LFS credential is needed. The client itself is
shared with the Bitbucket backend (`@/lib/util/git-lfs-client`).

## Branch resolution

The `branch` config option is optional. Resolution order on login:

1. If `branch` is set in the backend config, that value is used as-is (trimmed).
2. If `branch` is not set, `authenticate()` fetches the repository info from the GitHub API
   (`GET {api_root}/repos/{originRepo}`) and uses `default_branch` from the response.
3. If the API fetch fails (network error, auth error, etc.), or the response has no
   `default_branch`, the value falls back to `'master'`.

> **Note:** Docs that say "defaults to `master`" are inaccurate — the real default is the
> repository's own default branch as reported by GitHub.

## Example

```yaml
backend:
  name: github
  repo: owner/repo
  branch: main
  api_root: https://github.example.com/api/v3
  squash_merges: true
  cms_label_prefix: "decap-cms/"
  use_graphql: true
  preview_context: "vercel"
  open_authoring: true
  always_fork: true
publish_mode: editorial_workflow
```
