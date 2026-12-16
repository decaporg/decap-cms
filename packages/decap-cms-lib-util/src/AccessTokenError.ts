export const ACCESS_TOKEN_ERROR = 'ACCESS_TOKEN_ERROR';

export default class AccessTokenError extends Error {
  message: string;
  // Retrying can't help, so requestWithBackoff throws it at once.
  permanent: boolean;

  constructor(message: string, { permanent = false }: { permanent?: boolean } = {}) {
    super(message);
    this.message = message;
    this.name = ACCESS_TOKEN_ERROR;
    this.permanent = permanent;
  }
}

export function isPermanentAccessTokenError(error: unknown) {
  const { name, permanent } = (error ?? {}) as { name?: unknown; permanent?: unknown };
  // By name, not instanceof, in case a site bundles two copies of this package.
  return name === ACCESS_TOKEN_ERROR && permanent === true;
}

/**
 * The error to throw for a failed token refresh. The authenticators put the token
 * endpoint's HTTP status on their errors. When the endpoint answered and turned the
 * refresh token down, retrying fails the same way, so this returns a permanent
 * AccessTokenError. Network errors, 5xx and 429 are returned as they are, to be retried.
 */
export function refreshTokenError(error: unknown) {
  const status = (error as { status?: unknown } | null)?.status;
  if (typeof status === 'number' && status < 500 && status !== 429) {
    const reason = error instanceof Error ? error.message : String(error);
    return new AccessTokenError(`Failed to refresh access token: ${reason}`, { permanent: true });
  }
  return error;
}
