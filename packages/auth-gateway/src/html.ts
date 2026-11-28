// The page the OAuth callback renders in the login popup. It speaks the popup
// protocol the CMS's `NetlifyAuthenticator` (decap-cms/lib/auth) expects:
//
// 1. The popup posts `authorizing:<provider>` to its opener. That string is no
//    secret, so it may go to any origin.
// 2. The CMS checks the message came from the gateway's origin and echoes it
//    back to the popup.
// 3. The popup checks the echo came from its opener and from an origin allowed
//    for the site, then posts `authorization:<provider>:success:<json>` (or
//    `:error:<json>`) with that origin as the target. The token is never
//    posted to an origin the gateway did not allow: this is the security
//    boundary of the flow.

/** JSON that is safe to place inside an inline <script>. */
export function scriptJson(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replaceAll(String.fromCharCode(0x2028), '\\u2028')
    .replaceAll(String.fromCharCode(0x2029), '\\u2029');
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface PopupPageOptions {
  provider: string;
  /** The full `authorization:...` message. */
  message: string;
  /** Exact origins the message may be posted to. */
  allowedOrigins: readonly string[];
  /** Text shown in the popup while it hands the result over. */
  status: string;
  nonce: string;
}

export function renderPopupPage({ provider, message, allowedOrigins, status, nonce }: PopupPageOptions): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="no-referrer">
<title>Signing in</title>
<style nonce="${nonce}">body{font:16px/1.5 system-ui,sans-serif;margin:0;display:grid;place-items:center;min-height:100vh;color:#313d3e}</style>
</head>
<body>
<p id="status">${escapeHtml(status)}</p>
<script nonce="${nonce}">
(function () {
  var provider = ${scriptJson(provider)};
  var message = ${scriptJson(message)};
  var allowed = ${scriptJson(allowedOrigins)};
  var opener = window.opener;
  if (!opener) {
    document.getElementById('status').textContent = 'This window was not opened by the CMS. You can close it.';
    return;
  }
  window.addEventListener('message', function (event) {
    if (event.source !== opener) return;
    if (event.data !== 'authorizing:' + provider) return;
    if (allowed.indexOf(event.origin) === -1) return;
    opener.postMessage(message, event.origin);
  });
  opener.postMessage('authorizing:' + provider, '*');
})();
</script>
</body>
</html>
`;
}
