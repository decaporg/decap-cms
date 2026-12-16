import trim from 'lodash/trim';
import trimEnd from 'lodash/trimEnd';

import { createNonce, validateNonce, isInsecureProtocol, isToken } from './utils';

async function sha256(text) {
  const encoder = new TextEncoder();
  const data = encoder.encode(text);
  const digest = await window.crypto.subtle.digest('SHA-256', data);
  const sha = String.fromCharCode(...new Uint8Array(digest));
  return sha;
}

// based on https://github.com/auth0/auth0-spa-js/blob/9a83f698127eae7da72691b0d4b1b847567687e3/src/utils.ts#L147
function generateVerifierCode() {
  // characters that can be used for codeVerifier
  // excludes _~ as if included would cause an uneven distribution as char.length would no longer be a factor of 256
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-.';
  const randomValues = Array.from(window.crypto.getRandomValues(new Uint8Array(128)));
  return randomValues
    .map(val => {
      return chars[val % chars.length];
    })
    .join('');
}

async function createCodeChallenge(codeVerifier) {
  const sha = await sha256(codeVerifier);
  // https://tools.ietf.org/html/rfc7636#appendix-A
  return btoa(sha).split('=')[0].replace(/\+/g, '-').replace(/\//g, '_');
}

const CODE_VERIFIER_STORAGE_KEY = 'decap-cms-pkce-verifier-code';

// Carries the token endpoint's status, so callers can tell a rejected refresh
// token (4xx) from an outage (5xx)
function tokenError(message, status) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function createCodeVerifier() {
  const codeVerifier = generateVerifierCode();
  window.sessionStorage.setItem(CODE_VERIFIER_STORAGE_KEY, codeVerifier);
  return codeVerifier;
}

function getCodeVerifier() {
  return window.sessionStorage.getItem(CODE_VERIFIER_STORAGE_KEY);
}

function clearCodeVerifier() {
  window.sessionStorage.removeItem(CODE_VERIFIER_STORAGE_KEY);
}

export default class PkceAuthenticator {
  /**
   *  @typedef {Object} PkceConfig
   *  @prop {boolean} [use_oidc]
   *  @prop {string} base_url
   *  @prop {string} [auth_endpoint]
   *  @prop {string} [auth_token_endpoint]
   *  @prop {string} [auth_token_endpoint_content_type]
   *  @prop {string} app_id
   */

  /**
   * @param {PkceConfig} config
   */
  constructor(config = {}) {
    const useOidc = config.use_oidc;
    const baseURL = trimEnd(config.base_url, '/');
    const authEndpoint = trim(config.auth_endpoint, '/');
    const authTokenEndpoint = trim(config.auth_token_endpoint, '/');
    if (useOidc) {
      // The code will try to auto-find the correct token/auth endpoints using OIDC standards
      this.oidc_url = baseURL;
    } else {
      this.auth_url = `${baseURL}/${authEndpoint}`;
      this.auth_token_url = `${baseURL}/${authTokenEndpoint}`;
    }
    this.auth_token_endpoint_content_type = config.auth_token_endpoint_content_type;
    this.appID = config.app_id;
  }

  async _loadOidcConfig() {
    if (this.auth_url && this.auth_token_url) return;
    if (!this.oidc_url) throw new Error('Missing auth URLs');

    const response = await fetch(`${this.oidc_url}/.well-known/openid-configuration`).catch(() => {
      throw new Error('Failed to load OIDC configuration');
    });
    if (!response.ok) {
      throw new Error('Bad response while getting OIDC configuration');
    }
    const json = await response.json().catch(() => {
      throw new Error('Failed to parse OIDC configuration JSON');
    });
    if (!json.authorization_endpoint || !json.token_endpoint) {
      throw new Error('OIDC configuration missing endpoint fields');
    }
    this.auth_url = json.authorization_endpoint;
    this.auth_token_url = json.token_endpoint;
  }

  async authenticate(options, cb) {
    if (isInsecureProtocol()) {
      return cb(new Error('Cannot authenticate over insecure protocol!'));
    }
    try {
      await this._loadOidcConfig();
    } catch (err) {
      return cb(err);
    }

    const authURL = new URL(this.auth_url);
    authURL.searchParams.set('client_id', this.appID);
    authURL.searchParams.set('redirect_uri', document.location.origin + document.location.pathname);
    authURL.searchParams.set('response_type', 'code');
    authURL.searchParams.set('scope', options.scope);

    const state = JSON.stringify({ auth_type: 'pkce', nonce: createNonce() });

    authURL.searchParams.set('state', state);

    authURL.searchParams.set('code_challenge_method', 'S256');
    const codeVerifier = createCodeVerifier();
    const codeChallenge = await createCodeChallenge(codeVerifier);
    authURL.searchParams.set('code_challenge', codeChallenge);

    document.location.assign(authURL.href);
  }

  /**
   * Complete authentication if we were redirected back to from the provider.
   */
  async completeAuth(cb) {
    const params = new URLSearchParams(document.location.search);

    // Remove code from url
    window.history.replaceState(null, '', document.location.pathname);

    if (!params.has('code') && !params.has('error')) {
      return;
    }

    let nonce;
    try {
      nonce = JSON.parse(params.get('state')).nonce;
    } catch (SyntaxError) {
      nonce = JSON.parse(params.get('state').replace(/\\"/g, '"')).nonce;
    }

    const validNonce = validateNonce(nonce);
    if (!validNonce) {
      clearCodeVerifier();
      return cb(new Error('Invalid nonce'));
    }

    if (params.has('error')) {
      clearCodeVerifier();
      return cb(new Error(`${params.get('error')}: ${params.get('error_description')}`));
    }

    if (params.has('code')) {
      try {
        await this._loadOidcConfig();
      } catch (err) {
        clearCodeVerifier();
        return cb(err);
      }

      const code = params.get('code');

      let data;
      try {
        data = await this._requestToken({
          client_id: this.appID,
          code,
          grant_type: 'authorization_code',
          redirect_uri: document.location.origin + document.location.pathname,
          code_verifier: getCodeVerifier(),
        });
      } catch (err) {
        clearCodeVerifier();
        return cb(err);
      }

      //no need for verifier code so remove
      clearCodeVerifier();
      cb(null, { token: data.access_token, ...data });
    }
  }

  /**
   * Exchange a refresh token for a new access token.
   * Returns the new credentials so callers can persist them.
   */
  async refresh({ refresh_token }) {
    if (!refresh_token) {
      throw new Error('Missing refresh token');
    }
    await this._loadOidcConfig();

    const data = await this._requestToken({
      client_id: this.appID,
      grant_type: 'refresh_token',
      redirect_uri: document.location.origin + document.location.pathname,
      refresh_token,
    });
    if (!isToken(data.access_token)) {
      throw tokenError('Invalid token refresh response', 200);
    }

    // A provider that doesn't rotate refresh tokens leaves the current one valid
    return {
      token: data.access_token,
      ...data,
      refresh_token: isToken(data.refresh_token) ? data.refresh_token : refresh_token,
    };
  }

  async _requestToken(token_request_body_object) {
    const authURL = new URL(this.auth_token_url);

    const response = await fetch(authURL.href, {
      method: 'POST',
      body: this.auth_token_endpoint_content_type.startsWith('application/x-www-form-urlencoded')
        ? new URLSearchParams(Object.entries(token_request_body_object)).toString()
        : JSON.stringify(token_request_body_object),
      headers: {
        'Content-Type': this.auth_token_endpoint_content_type,
      },
    });
    const data = await response.json().catch(() => null);
    if (!response.ok || !data || data.error) {
      throw tokenError(
        data?.error_description || data?.error || `Failed to get token: ${response.status}`,
        response.status,
      );
    }
    return data;
  }
}
