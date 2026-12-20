export function createNonce() {
  const nonce = crypto.randomUUID();
  window.sessionStorage.setItem('decap-cms-auth', JSON.stringify({ nonce }));
  return nonce;
}

export function validateNonce(check) {
  const auth = window.sessionStorage.getItem('decap-cms-auth');
  const valid = auth && JSON.parse(auth).nonce;
  window.sessionStorage.removeItem('decap-cms-auth');
  // With no login in progress `valid` is null, so a callback carrying
  // state={"nonce":null} would otherwise pass (login CSRF).
  return typeof valid === 'string' && valid.length > 0 && check === valid;
}

export function isInsecureProtocol() {
  return (
    document.location.protocol !== 'https:' &&
    // TODO: Is insecure localhost a bad idea as well? I don't think it is, since you are not actually
    //       sending the token over the internet in this case, assuming the auth URL is secure.
    document.location.hostname !== 'localhost' &&
    document.location.hostname !== '127.0.0.1'
  );
}

// A usable access or refresh token in a token endpoint's response
export function isToken(value) {
  return typeof value === 'string' && value.trim() !== '';
}
