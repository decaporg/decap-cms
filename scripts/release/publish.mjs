#!/usr/bin/env node

/**
 * Uploads the tarballs pack.mjs produced, with the npm CLI.
 *
 *   node scripts/release/publish.mjs --dir=<pack dir> --tag=next [--stage] [--provenance] [--dry-run]
 *
 * `--stage` runs `npm stage publish`: the version is uploaded but not public until a maintainer
 * approves it on npmjs.com (or `npm stage approve`) with 2FA. Without it, `npm publish` makes it
 * public at once. Authentication is npm trusted publishing (OIDC) in GitHub Actions; there is no
 * token. The trusted publisher configured on npm must allow the action used (stage or publish).
 *
 * Safe to re-run: a version npm already holds, published or staged, counts as done. The npm CLI is
 * used rather than `pnpm publish`: npm (>= 11.15) is the client that documents both OIDC and
 * staging, and the tarballs are already packed (by pnpm, which resolves `catalog:` specifiers).
 */

import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { delay, isPrerelease, logger, PACK_MANIFEST, parseArgs } from './lib.mjs';

const log = logger('publish');

const ATTEMPTS = 3;
const RETRY_DELAY_MS = 30_000;
// npm answers a re-upload of a version it already holds with these, not with success.
const ALREADY_PUBLISHED = /cannot publish over the previously published versions/i;
const ALREADY_STAGED = /cannot publish over previously staged version|already (been )?staged/i;
// Everything else is retried. That includes E404 / ENEEDAUTH: when the OIDC token exchange fails
// intermittently, npm carries on unauthenticated and reports exactly those, and a retry fixes it.
// A real permission error costs two extra attempts, about a minute.

function upload(tarball, options) {
  const args = options.stage ? ['stage', 'publish'] : ['publish'];
  args.push(tarball, `--tag=${options.tag}`, '--access=public');
  if (options.provenance) {
    args.push('--provenance');
  }
  if (options['dry-run']) {
    args.push('--dry-run');
  }
  log.info(`npm ${args.join(' ')}`);
  const result = spawnSync('npm', args, { encoding: 'utf8' });
  process.stdout.write(result.stdout ?? '');
  process.stderr.write(result.stderr ?? '');
  return { ok: result.status === 0, output: `${result.stdout}\n${result.stderr}` };
}

async function release(pkg, tarball, options) {
  const label = `${pkg.name}@${pkg.version}`;
  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    const { ok, output } = upload(tarball, options);
    if (ok) {
      const action = options.stage ? 'staged' : 'published';
      return options['dry-run'] ? `dry run: would have ${action} ${label}` : `${action} ${label}`;
    }
    if (ALREADY_PUBLISHED.test(output)) {
      return `${label} is already published`;
    }
    if (ALREADY_STAGED.test(output)) {
      return `${label} is already staged, awaiting approval`;
    }
    if (attempt === ATTEMPTS) {
      throw new Error(`${label} failed (attempt ${attempt}/${ATTEMPTS})`);
    }
    log.info(`${label} failed, retrying in ${RETRY_DELAY_MS / 1000}s (attempt ${attempt}/${ATTEMPTS})`);
    await delay(RETRY_DELAY_MS);
  }
  throw new Error(`${label}: exhausted retries`);
}

async function main() {
  const options = parseArgs(process.argv.slice(2), ['dir', 'tag', 'stage', 'provenance', 'dry-run']);
  if (!options.dir || options.dir === true || !options.tag || options.tag === true) {
    throw new Error('--dir=<pack dir> and --tag=<dist-tag> are required');
  }
  const dir = resolve(options.dir);
  const { packages } = JSON.parse(readFileSync(join(dir, PACK_MANIFEST), 'utf8'));

  const failures = [];
  for (const pkg of packages) {
    if (options.tag === 'latest' && isPrerelease(pkg.version)) {
      failures.push(`${pkg.name}@${pkg.version}: a prerelease must not go out as latest`);
      continue;
    }
    try {
      log.info(await release(pkg, join(dir, pkg.file), options));
    } catch (e) {
      // One package failing must not strand the others; the run still fails at the end.
      failures.push(e.message);
    }
  }

  if (failures.length > 0) {
    for (const failure of failures) {
      log.error(failure);
    }
    process.exit(1);
  }
}

main().catch(e => {
  log.error(e.message);
  process.exit(1);
});
