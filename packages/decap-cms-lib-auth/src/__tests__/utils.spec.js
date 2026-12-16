import { createNonce, validateNonce } from '../utils';

describe('auth utils', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    window.localStorage.clear();
  });

  it('should validate and clear nonce from session storage', () => {
    const nonce = createNonce();

    expect(validateNonce(nonce)).toBe(true);
    expect(window.sessionStorage.getItem('decap-cms-auth')).toBeNull();
  });

  it('should reject a callback when no login was started', () => {
    expect(validateNonce(null)).toBe(false);
    expect(validateNonce(undefined)).toBe(false);
    expect(validateNonce('')).toBe(false);
  });

  it('should reject a null nonce when the stored nonce is not a string', () => {
    window.sessionStorage.setItem('decap-cms-auth', JSON.stringify({ nonce: null }));
    expect(validateNonce(null)).toBe(false);

    window.sessionStorage.setItem('decap-cms-auth', JSON.stringify({}));
    expect(validateNonce(undefined)).toBe(false);
  });

  it('should reject a mismatched nonce', () => {
    createNonce();

    expect(validateNonce('other')).toBe(false);
    expect(validateNonce(null)).toBe(false);
  });

  it('should not clear local storage nonce key', () => {
    window.localStorage.setItem('decap-cms-auth', 'local-only');
    const nonce = createNonce();

    validateNonce(nonce);

    expect(window.localStorage.getItem('decap-cms-auth')).toBe('local-only');
  });
});
