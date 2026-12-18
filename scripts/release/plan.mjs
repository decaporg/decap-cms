#!/usr/bin/env node

/**
 * Release plan: which workspace packages carry a version that is not public on npm yet.
 *
 *   node scripts/release/plan.mjs --tag=next [--require-prerelease]
 *
 * Prints the plan and, in GitHub Actions, sets the `count` and `packages` step outputs. A version
 * that is staged but not yet approved is not public, so it is planned again; publish.mjs treats
 * "already staged" as done, and verify.mjs waits for the approval.
 *
 * Guards, so the wrong line can never move a dist-tag and nothing ships without notes:
 * - `--require-prerelease` fails on any planned stable version (the v4 line publishes only
 *   prereleases until it graduates, see releasing.md).
 * - a prerelease is never planned under `latest`.
 * - every planned version needs its `## <version>` section in the package's CHANGELOG.md, which
 *   becomes the GitHub release (`pnpm release:version` writes it).
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  changelogSection,
  fetchVersion,
  isPrerelease,
  logger,
  parseArgs,
  publishablePackages,
  setOutput,
} from './lib.mjs';

const log = logger('plan');

function readChangelog(dir) {
  try {
    return readFileSync(join(dir, 'CHANGELOG.md'), 'utf8');
  } catch {
    return '';
  }
}

async function main() {
  const options = parseArgs(process.argv.slice(2), ['tag', 'require-prerelease']);
  const tag = options.tag;
  if (!tag || tag === true) {
    throw new Error('--tag=<dist-tag> is required');
  }

  const planned = [];
  for (const pkg of publishablePackages()) {
    const published = await fetchVersion(pkg.name, pkg.version);
    if (published) {
      log.info(`${pkg.name}@${pkg.version} is already on npm, skipping`);
      continue;
    }
    if (options['require-prerelease'] && !isPrerelease(pkg.version)) {
      throw new Error(`${pkg.name}@${pkg.version} is not a prerelease; this line only publishes prereleases`);
    }
    if (tag === 'latest' && isPrerelease(pkg.version)) {
      throw new Error(`${pkg.name}@${pkg.version} is a prerelease; refusing to publish it under latest`);
    }
    if (!changelogSection(readChangelog(pkg.dir), pkg.version)) {
      throw new Error(`${pkg.name}@${pkg.version} has no "## ${pkg.version}" section in its CHANGELOG.md`);
    }
    log.info(`${pkg.name}@${pkg.version} will be released under "${tag}"`);
    planned.push(pkg);
  }

  if (planned.length === 0) {
    log.info('Nothing to release');
  }
  setOutput('count', String(planned.length));
  setOutput('packages', JSON.stringify(planned.map(({ name, version }) => ({ name, version }))));
}

main().catch(e => {
  log.error(e.message);
  process.exit(1);
});
