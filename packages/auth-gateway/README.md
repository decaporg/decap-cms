# @decap/auth-gateway

The sign-in gateway for Decap CMS: lets editors sign in with GitHub without Netlify. It serves the
login popup and the token refresh endpoint that the GitHub backend's `auth_type: gateway` talks to.
Run it yourself, or use a hosted gateway (Laika Cloud, Decap Turbo) that speaks the same protocol.

It is a dependency-free fetch handler, `(Request) => Promise<Response>`, so it runs on Cloudflare
Workers, Deno, Bun, Vercel and Netlify functions, or Node through the included `node:http` adapter.

## How a sign-in works

1. The editor clicks "Login with GitHub". The CMS opens a popup on
   `GET /auth?provider=github&site_id=<host>&scope=repo`.
2. The gateway checks the site is known (has at least one allowed origin) and the scope is allowed,
   sets a short-lived `HttpOnly` state cookie, and redirects to GitHub's authorize page with a
   signed `state`.
3. GitHub redirects back to `GET /callback`. The gateway verifies the state's signature, age (ten
   minutes) and that it matches the cookie, then exchanges the code for a token with the client
   secret, server side.
4. The callback page hands the token to the CMS with `postMessage`: it announces itself to its
   opener, waits for the CMS to answer, and posts the token only to the CMS's origin, and only if
   that origin is allowed for the site. The page carries a strict nonce CSP and is never cached.

With a GitHub App (rather than an OAuth App) the token expires after eight hours and comes with a
refresh token. The CMS refreshes it with `POST /auth/refresh?provider=github&site_id=<host>` (form
body `refresh_token=...`), which only answers requests whose `Origin` is allowed for the site.

The client secret and the refresh exchange never leave the gateway; the CMS only ever holds the
user's own token.

## Run it

Register a GitHub OAuth App or GitHub App with the callback URL `https://<gateway host>/callback`,
then:

```sh
GITHUB_CLIENT_ID=... \
GITHUB_CLIENT_SECRET=... \
STATE_SECRET="$(openssl rand -base64 48)" \
ALLOWED_ORIGINS=https://cms.example.com,https://www.example.com \
PUBLIC_ORIGIN=https://auth.example.com \
npx decap-auth-gateway
```

| Variable               | Required |                                                                                        |
| ---------------------- | -------- | -------------------------------------------------------------------------------------- |
| `GITHUB_CLIENT_ID`     | yes      | Client ID of the OAuth App or GitHub App.                                              |
| `GITHUB_CLIENT_SECRET` | yes      | Its client secret.                                                                     |
| `STATE_SECRET`         | yes      | At least 32 characters. Signs the OAuth state; keep it the same on every instance.     |
| `ALLOWED_ORIGINS`      | yes      | Comma-separated exact origins the CMS runs on (`https://cms.example.com`, no path).    |
| `PUBLIC_ORIGIN`        | yes      | The origin the gateway is reached at. Request URLs are built from it, not from `Host`. |
| `PORT`                 | no       | Default `8787`.                                                                        |
| `BASE_PATH`            | no       | Mount under a path, e.g. `/oauth`.                                                     |
| `GITHUB_BASE_URL`      | no       | GitHub Enterprise Server URL. Default `https://github.com`.                            |
| `ALLOWED_SCOPES`       | no       | Comma-separated scopes the CMS may ask for. Default `repo,public_repo`.                |

Then point the CMS at it:

```yaml
backend:
  name: github
  repo: owner/site
  auth_type: gateway
  base_url: https://auth.example.com
```

## Use it as a library

```ts
import { createGateway } from '@decap/auth-gateway';

const gateway = createGateway({
  github: { clientId: env.GITHUB_CLIENT_ID, clientSecret: env.GITHUB_CLIENT_SECRET },
  secret: env.STATE_SECRET,
  allowedOrigins: ['https://cms.example.com'],
});

// Cloudflare Workers, Deno, Bun:
export default { fetch: gateway };
```

`allowedOrigins` can also be a function of the `site_id`, which is how a hosted, multi-site gateway
looks sites up:

```ts
allowedOrigins: async siteId => (await db.site(siteId))?.origins ?? [],
```

An unknown site returns `[]` and the login is refused. Origins the function returns that are not
bare origins are dropped.

On Node, `createNodeServer(options)` from `@decap/auth-gateway/node` wraps the handler in a
`node:http` server; it takes the same options plus `publicOrigin`.

| Option           |                                                                             |
| ---------------- | --------------------------------------------------------------------------- |
| `github`         | `{ clientId, clientSecret, baseUrl? }`                                      |
| `secret`         | Signs the state, at least 32 characters.                                    |
| `allowedOrigins` | A list of origins for every site, or `(siteId) => origins`.                 |
| `callbackUrl`    | The registered callback URL. Default `<request origin><basePath>/callback`. |
| `basePath`       | Path prefix. Default none.                                                  |
| `scopes`         | Scopes the CMS may request. Default `['repo', 'public_repo']`.              |

## Routes

| Route                |                                                                         |
| -------------------- | ----------------------------------------------------------------------- |
| `GET /auth`          | Starts a sign-in (`provider=github`, `site_id`, `scope`).               |
| `GET /callback`      | GitHub's redirect target; renders the hand-over page.                   |
| `POST /auth/refresh` | Refreshes an expiring token (`provider=github`, `site_id`). CORS-gated. |
| `GET /health`        | `{ "ok": true }`.                                                       |

## Security notes

- Tokens are only posted to an exact origin the gateway allows for the site, after the CMS window
  that opened the popup has answered from it. Never allow `*` or a wildcard origin.
- The state is HMAC-signed, expires after ten minutes and is bound to the browser by a cookie, so a
  callback link cannot be replayed in another browser (login CSRF).
- Do not set `Cross-Origin-Opener-Policy: same-origin` in front of the gateway: it cuts the popup
  off from the CMS window and the hand-over can never happen.
- Run it over HTTPS. The state cookie is `Secure` (browsers accept that on `http://localhost` for
  development).
