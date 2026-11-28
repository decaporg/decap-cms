// The OAuth `state` round trip. The value sent to GitHub is
// `<payload>.<signature>`: the payload names the site and carries a nonce and
// the time it was issued, the signature is an HMAC-SHA256 over the payload
// with the gateway's secret. The nonce is also set in a cookie on the
// gateway's origin, so a state value only completes a login in the browser
// that started it (login CSRF).

const encoder = new TextEncoder();

export const STATE_TTL_MS = 10 * 60 * 1000;

export interface StatePayload {
  /** Random nonce, also stored in the state cookie. */
  n: string;
  /** The site the login is for. */
  s: string;
  /** Issued at, ms since the epoch. */
  t: number;
}

export function base64UrlEncode(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlDecode(value: string): Uint8Array {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (value.length % 4)) % 4);
  return Uint8Array.from(atob(padded), char => char.charCodeAt(0));
}

export function randomToken(byteLength = 32): string {
  return base64UrlEncode(crypto.getRandomValues(new Uint8Array(byteLength)));
}

const keyCache = new Map<string, Promise<CryptoKey>>();

function hmacKey(secret: string): Promise<CryptoKey> {
  let key = keyCache.get(secret);
  if (!key) {
    key = crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, [
      'sign',
      'verify',
    ]);
    keyCache.set(secret, key);
  }
  return key;
}

export async function signState(payload: StatePayload, secret: string): Promise<string> {
  const body = base64UrlEncode(encoder.encode(JSON.stringify(payload)));
  const signature = await crypto.subtle.sign('HMAC', await hmacKey(secret), encoder.encode(body));
  return `${body}.${base64UrlEncode(new Uint8Array(signature))}`;
}

/**
 * Returns the payload of a state value this gateway signed, or null when the
 * signature does not match, the value is malformed, or it is older than
 * {@link STATE_TTL_MS}.
 */
export async function verifyState(value: string, secret: string, now: number): Promise<StatePayload | null> {
  const [body, signature, ...rest] = value.split('.');
  if (!body || !signature || rest.length > 0) return null;

  let signatureBytes: Uint8Array;
  try {
    signatureBytes = base64UrlDecode(signature);
  } catch {
    return null;
  }
  // crypto.subtle.verify compares in constant time.
  const valid = await crypto.subtle.verify(
    'HMAC',
    await hmacKey(secret),
    signatureBytes as Uint8Array<ArrayBuffer>,
    encoder.encode(body),
  );
  if (!valid) return null;

  let payload: StatePayload;
  try {
    payload = JSON.parse(new TextDecoder().decode(base64UrlDecode(body))) as StatePayload;
  } catch {
    return null;
  }
  if (typeof payload.n !== 'string' || typeof payload.s !== 'string' || typeof payload.t !== 'number') return null;
  if (now - payload.t > STATE_TTL_MS || payload.t - now > 60_000) return null;
  return payload;
}
