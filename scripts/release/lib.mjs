/**
 * Shared helpers for the release scripts in this folder. The release process they implement is
 * described in docs/contributing/decisions/releasing.md.
 */

import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const ROOT = fileURLToPath(new URL('../..', import.meta.url));
export const REGISTRY = 'https://registry.npmjs.org';
export const PACK_MANIFEST = 'release-manifest.json';

const FETCH_ATTEMPTS = 3;
const FETCH_RETRY_DELAY_MS = 2000;

export function logger(scope) {
  return {
    info: msg => console.log(`[${scope}] ${msg}`),
    error: msg => console.error(`[${scope}] ERROR: ${msg}`),
  };
}

/** Parses `--key=value` and bare `--flag` arguments; anything not in `known` is an error. */
export function parseArgs(argv, known) {
  const options = {};
  for (const arg of argv) {
    const match = /^--([a-z-]+)(?:=(.*))?$/.exec(arg);
    if (!match || !known.includes(match[1])) {
      throw new Error(`Unknown argument: ${arg} (expected one of ${known.map(k => `--${k}`).join(', ')})`);
    }
    options[match[1]] = match[2] ?? true;
  }
  return options;
}

export function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/** Every non-private workspace package, as pnpm sees the workspace. */
export function publishablePackages() {
  const listing = execFileSync('pnpm', ['-r', 'ls', '--json', '--depth=-1'], { cwd: ROOT, encoding: 'utf8' });
  return JSON.parse(listing)
    .filter(pkg => pkg.name && !pkg.private)
    .map(pkg => ({ name: pkg.name, version: pkg.version, dir: pkg.path }));
}

export function isPrerelease(version) {
  return version.includes('-');
}

export function gitHead() {
  return execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim();
}

/** Writes `key=value` to the GitHub Actions step outputs when running in Actions. */
export function setOutput(key, value) {
  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(process.env.GITHUB_OUTPUT, `${key}=${value}\n`);
  }
}

/** Scoped names must have their separator encoded to address one version: `@scope%2fpkg`. */
export function encodeName(name) {
  return name.replaceAll('/', '%2f');
}

/** GETs JSON from the registry: null on 404, retries on network errors, 5xx and 429. */
export async function fetchJson(url, label) {
  for (let attempt = 1; attempt <= FETCH_ATTEMPTS; attempt++) {
    let response;
    try {
      response = await fetch(url, { headers: { accept: 'application/json' } });
    } catch (e) {
      if (attempt === FETCH_ATTEMPTS) {
        throw new Error(`${label}: ${e.message}`);
      }
      await delay(FETCH_RETRY_DELAY_MS);
      continue;
    }

    if (response.status === 404) {
      return null;
    }
    if (response.ok) {
      return response.json();
    }
    if (attempt === FETCH_ATTEMPTS || (response.status < 500 && response.status !== 429)) {
      throw new Error(`${label}: registry responded ${response.status}`);
    }
    await delay(FETCH_RETRY_DELAY_MS);
  }
  throw new Error(`${label}: exhausted registry retries`);
}

/** The public manifest of one version, or null while it is unpublished (or staged, not yet approved). */
export function fetchVersion(name, version) {
  return fetchJson(`${REGISTRY}/${encodeName(name)}/${version}`, `${name}@${version}`);
}

/** One version's section of a CHANGELOG.md (the body under `## <version>`), or null. */
export function changelogSection(changelog, version) {
  const lines = changelog.split('\n');
  const start = lines.findIndex(line => line.trim() === `## ${version}`);
  if (start === -1) {
    return null;
  }
  const rest = lines.slice(start + 1);
  const end = rest.findIndex(line => /^## /.test(line));
  return (end === -1 ? rest : rest.slice(0, end)).join('\n').trim() || null;
}

const DEPENDENCY_FIELDS = ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies'];
const WORKSPACE_PROTOCOL = /^(catalog|workspace):/;

/**
 * pnpm rewrites `catalog:` and `workspace:` specifiers when it packs; any other client ships them
 * verbatim and the package cannot be installed. Returns the offending `field.name: specifier`s.
 */
export function unresolvedSpecifiers(manifest) {
  const found = [];
  for (const field of DEPENDENCY_FIELDS) {
    for (const [dependency, specifier] of Object.entries(manifest[field] || {})) {
      if (typeof specifier === 'string' && WORKSPACE_PROTOCOL.test(specifier)) {
        found.push(`${field}.${dependency}: ${specifier}`);
      }
    }
  }
  return found;
}
