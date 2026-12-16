import unsentRequest from './unsentRequest';
import APIError from './APIError';
import { isPermanentAccessTokenError } from './AccessTokenError';

export interface FetchError extends Error {
  status: number;
}

interface API {
  rateLimiter?: Promise<void>;
  buildRequest: (req: ApiRequest) => ApiRequest | Promise<ApiRequest>;
  requestFunction?: (req: ApiRequest) => Promise<Response>;
}

export type ApiRequestObject = {
  url: string;
  params?: Record<string, string | boolean | number>;
  method?: 'POST' | 'PUT' | 'DELETE' | 'HEAD' | 'PATCH';
  headers?: Record<string, string>;
  body?: string | FormData;
  cache?: 'no-store';
};

export type ApiRequest = ApiRequestObject | string;

class RateLimitError extends Error {
  resetSeconds: number;

  constructor(message: string, resetSeconds: number) {
    super(message);
    if (resetSeconds < 0) {
      this.resetSeconds = 1;
    } else if (resetSeconds > 60 * 60) {
      this.resetSeconds = 60 * 60;
    } else {
      this.resetSeconds = resetSeconds;
    }
  }
}

async function parseJsonResponse(response: Response) {
  const json = await response.json();
  if (!response.ok) {
    return Promise.reject(json);
  }
  return json;
}

export function parseResponse(response: Response) {
  const contentType = response.headers.get('Content-Type');
  if (contentType && contentType.match(/json/)) {
    return parseJsonResponse(response);
  }
  const textPromise = response.text().then(text => {
    if (!response.ok) return Promise.reject(text);
    return text;
  });
  return textPromise;
}

export async function withBackoff<T>(
  api: API,
  request: () => Promise<T>,
  shouldRetry: (error: Error) => boolean,
  attempt = 1,
): Promise<T> {
  if (api.rateLimiter) await api.rateLimiter;

  try {
    return await request();
  } catch (err) {
    if (attempt > 5 || !shouldRetry(err)) throw err;

    if (!api.rateLimiter) {
      const timeout = err.resetSeconds || attempt * attempt;
      console.log(
        `Pausing requests for ${timeout} ${
          timeout === 1 ? 'second' : 'seconds'
        } due to fetch failures:`,
        err.message,
      );
      // All callers wait for the same timer. A lock only wakes one waiter.
      api.rateLimiter = new Promise<void>(resolve => {
        setTimeout(() => {
          api.rateLimiter = undefined;
          console.log('Done pausing requests');
          resolve();
        }, 1000 * timeout);
      });
    }
    return withBackoff(api, request, shouldRetry, attempt + 1);
  }
}

export function requestWithBackoff(api: API, req: ApiRequest, attempt = 1): Promise<Response> {
  async function request() {
    const builtRequest = await api.buildRequest(req);
    const requestFunction = api.requestFunction || unsentRequest.performRequest;
    const response: Response = await requestFunction(builtRequest);
    if (response.status === 429) {
      // GitLab/Bitbucket too many requests
      const text = await response.text().catch(() => 'Too many requests');
      throw new Error(text);
    } else if (response.status === 403) {
      // GitHub too many requests
      const json = await response.json().catch(() => ({ message: '' }));
      // Only GitHub's rate-limit body has a `message`; any other 403 body must
      // not throw here, or the catch below retries it as a fetch failure.
      const message = String(json?.message ?? '');
      if (message.match('API rate limit exceeded')) {
        // GitHub supplies a Unix timestamp, not the duration of the pause.
        const reset = Number(response.headers.get('X-RateLimit-Reset'));
        throw new RateLimitError(message, reset ? reset - Math.floor(Date.now() / 1000) : 60);
      }
      response.json = () => Promise.resolve(json);
    }
    return response;
  }
  return withBackoff(api, request, error => !isPermanentAccessTokenError(error), attempt);
}

// Options is an object which contains all the standard network request properties
// for modifying HTTP requests and may contains `params` property

type Param = string | number;

type ParamObject = Record<string, Param>;

type HeaderObj = Record<string, string>;

type HeaderConfig = {
  headers?: HeaderObj;
  token?: string | undefined;
};

type Backend = 'github' | 'gitlab' | 'bitbucket';

// RequestConfig contains all the standard properties of a Request object and
// several custom properties:
// - "headers" property is an object whose properties and values are string types
// - `token` property to allow passing tokens for users using a private repo.
// - `params` property for customizing response
// - `backend`(compulsory) to specify which backend to be used: Github, Gitlab etc.

type RequestConfig = Omit<RequestInit, 'headers'> &
  HeaderConfig & {
    backend: Backend;
    apiRoot?: string;
    params?: ParamObject;
  };

export const apiRoots = {
  github: 'https://api.github.com',
  gitlab: 'https://gitlab.com/api/v4',
  bitbucket: 'https://api.bitbucket.org/2.0',
};

export const endpointConstants = {
  singleRepo: {
    bitbucket: '/repositories',
    github: '/repos',
    gitlab: '/projects',
  },
};

const api = {
  buildRequest(req: ApiRequest) {
    return req;
  },
};

function constructUrlWithParams(url: string, params?: ParamObject) {
  if (params) {
    const paramList = [];
    for (const key in params) {
      paramList.push(`${key}=${encodeURIComponent(params[key])}`);
    }
    if (paramList.length) {
      url += `?${paramList.join('&')}`;
    }
  }
  return url;
}

async function constructRequestHeaders(headerConfig: HeaderConfig) {
  const { token, headers } = headerConfig;
  const baseHeaders: HeaderObj = { 'Content-Type': 'application/json; charset=utf-8', ...headers };
  if (token) {
    baseHeaders['Authorization'] = `Bearer ${token}`;
  }
  return Promise.resolve(baseHeaders);
}

function handleRequestError(error: FetchError, responseStatus: number, backend: Backend) {
  throw new APIError(error.message, responseStatus, backend);
}

export async function apiRequest(
  path: string,
  config: RequestConfig,
  parser = (response: Response) => parseResponse(response),
) {
  const { token, backend, ...props } = config;
  const options = { cache: 'no-cache', ...props };
  const headers = await constructRequestHeaders({ headers: options.headers || {}, token });
  const baseUrl = config.apiRoot ?? apiRoots[backend];
  const url = constructUrlWithParams(`${baseUrl}${path}`, options.params);
  let responseStatus = 500;
  try {
    const req = unsentRequest.fromFetchArguments(url, {
      ...options,
      headers,
    }) as unknown as ApiRequest;
    const response = await requestWithBackoff(api, req);
    responseStatus = response.status;
    const parsedResponse = await parser(response);
    return parsedResponse;
  } catch (error) {
    return handleRequestError(error, responseStatus, backend);
  }
}

export async function getDefaultBranchName(configs: {
  backend: Backend;
  repo: string;
  token?: string;
  apiRoot?: string;
}) {
  let apiPath;
  const { token, backend, repo, apiRoot } = configs;
  switch (backend) {
    case 'gitlab': {
      apiPath = `/projects/${encodeURIComponent(repo)}`;
      break;
    }
    case 'bitbucket': {
      apiPath = `/repositories/${repo}`;
      break;
    }
    default: {
      apiPath = `/repos/${repo}`;
    }
  }
  const repoInfo = await apiRequest(apiPath, { token, backend, apiRoot });
  let defaultBranchName;
  if (backend === 'bitbucket') {
    const {
      mainbranch: { name },
    } = repoInfo;
    defaultBranchName = name;
  } else {
    const { default_branch } = repoInfo;
    defaultBranchName = default_branch;
  }
  return defaultBranchName;
}

export function getFileKey(id: string, isText: boolean) {
  return isText ? `gh.${id}` : `gh.${id}.blob`;
}

export async function readFile(
  id: string | null | undefined,
  fetchContent: () => Promise<string | Blob>,
  localForage: LocalForage,
  isText: boolean,
) {
  const key = id ? getFileKey(id, isText) : null;
  const cached = key ? await localForage.getItem<string | Blob>(key) : null;
  if (cached) {
    return cached;
  }

  const content = await fetchContent();
  if (key) {
    await localForage.setItem(key, content);
  }
  return content;
}

export type FileMetadata = {
  author: string;
  updatedOn: string;
};

// A blob can occur at several paths, each with its own last commit. For
// path-aware backends keep only the most recently seen revision at that path.
export async function getCachedMetadata(localForage: LocalForage, key: string, id: string) {
  const cached = await localForage.getItem<{ id: string; metadata: FileMetadata }>(key);
  return cached?.id === id ? cached.metadata : null;
}

export async function readFileMetadata(
  id: string | null | undefined,
  fetchMetadata: () => Promise<FileMetadata>,
  localForage: LocalForage,
  pathKey?: string,
) {
  if (!id) return fetchMetadata();
  const key = pathKey || `gh.${id}.meta`;
  const cached = pathKey
    ? await getCachedMetadata(localForage, key, id)
    : await localForage.getItem<FileMetadata>(key);
  if (cached) return cached;

  const metadata = await fetchMetadata();
  await localForage.setItem(key, pathKey ? { id, metadata } : metadata);
  return metadata;
}

/**
 * Keywords for inferring a status that will provide a deploy preview URL.
 */
const PREVIEW_CONTEXT_KEYWORDS = ['deploy'];

/**
 * Check a given status context string to determine if it provides a link to a
 * deploy preview. Checks for an exact match against `previewContext` if given,
 * otherwise checks for inclusion of a value from `PREVIEW_CONTEXT_KEYWORDS`.
 */
export function isPreviewContext(context: string, previewContext: string) {
  if (previewContext) {
    return context === previewContext;
  }
  return PREVIEW_CONTEXT_KEYWORDS.some(keyword => context.includes(keyword));
}

export enum PreviewState {
  Other = 'other',
  Success = 'success',
}

/**
 * Retrieve a deploy preview URL from an array of statuses. By default, a
 * matching status is inferred via `isPreviewContext`.
 */
export function getPreviewStatus(
  statuses: {
    context: string;
    target_url: string;
    state: PreviewState;
  }[],
  previewContext: string,
) {
  return statuses.find(({ context }) => {
    return isPreviewContext(context, previewContext);
  });
}

function getConflictingBranches(branchName: string) {
  // for cms/posts/post-1, conflicting branches are cms/posts, cms
  const parts = branchName.split('/');
  parts.pop();

  const conflictingBranches = parts.reduce((acc, _, index) => {
    acc = [...acc, parts.slice(0, index + 1).join('/')];
    return acc;
  }, [] as string[]);

  return conflictingBranches;
}

export async function throwOnConflictingBranches(
  branchName: string,
  getBranch: (name: string) => Promise<{ name: string }>,
  apiName: string,
) {
  const possibleConflictingBranches = getConflictingBranches(branchName);

  const conflictingBranches = await Promise.all(
    possibleConflictingBranches.map(b =>
      getBranch(b)
        .then(b => b.name)
        .catch(() => ''),
    ),
  );

  const conflictingBranch = conflictingBranches.filter(Boolean)[0];
  if (conflictingBranch) {
    throw new APIError(
      `Failed creating branch '${branchName}' since there is already a branch named '${conflictingBranch}'. Please delete the '${conflictingBranch}' branch and try again`,
      500,
      apiName,
    );
  }
}
