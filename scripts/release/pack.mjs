#!/usr/bin/env node

/**
 * Packs every workspace package whose version is not public on npm yet, and checks each tarball
 * before anything leaves the machine.
 *
 *   node scripts/release/pack.mjs --out=<dir>
 *
 * Packing goes through pnpm, which runs each package's `prepack` (decap-cms: the library build and
 * the CDN bundle) and rewrites `catalog:` / `workspace:` specifiers to real ranges. The tarballs
 * are then published with the npm CLI (publish.mjs), so what is tested (smoke.mjs) is byte for
 * byte what is uploaded. Writes `<dir>/release-manifest.json` for the later steps.
 *
 * Each packed package.json must:
 * - carry the name and version of the workspace package (no surprise from a lifecycle script);
 * - point only at files the tarball contains (`bin`, `main`, `unpkg`, `jsdelivr`): a package
 *   without a `prepack` build ships whatever stale `dist/` the machine has;
 * - have no unresolved `catalog:` / `workspace:` specifiers (see issue #7979 on the v3 line);
 * - have no upper bound in `engines.node`: consumers install this package into their own site's
 *   build, and an upper bound fails Yarn 1 installs on every newer Node LTS.
 */

import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

import {
  fetchVersion,
  gitHead,
  logger,
  PACK_MANIFEST,
  parseArgs,
  publishablePackages,
  ROOT,
  unresolvedSpecifiers,
} from './lib.mjs';

const log = logger('pack');

function packedManifest(tarball) {
  return JSON.parse(execFileSync('tar', ['-xzOf', tarball, 'package/package.json'], { encoding: 'utf8' }));
}

function packedFiles(tarball) {
  return new Set(
    execFileSync('tar', ['-tzf', tarball], { encoding: 'utf8' })
      .split('\n')
      .filter(Boolean)
      .map(file => file.replace(/^package\//, '')),
  );
}

/** Files the manifest points consumers at: `bin` targets, `main`, and the CDN fields. */
function entryFiles(manifest) {
  const bins = typeof manifest.bin === 'string' ? [manifest.bin] : Object.values(manifest.bin ?? {});
  return [...bins, manifest.main, manifest.unpkg, manifest.jsdelivr]
    .filter(Boolean)
    .map(file => file.replace(/^\.\//, ''));
}

function checkPacked(pkg, manifest, files) {
  const issues = [];
  if (manifest.name !== pkg.name || manifest.version !== pkg.version) {
    issues.push(`packed as ${manifest.name}@${manifest.version}, expected ${pkg.name}@${pkg.version}`);
  }
  for (const file of entryFiles(manifest)) {
    if (!files.has(file)) {
      issues.push(`package.json points at ${file}, which is not in the tarball (was it built?)`);
    }
  }
  issues.push(...unresolvedSpecifiers(manifest).map(found => `unresolved specifier ${found}`));
  const node = manifest.engines?.node;
  if (node && node.includes('<')) {
    issues.push(`engines.node "${node}" has an upper bound; consumers on newer Node versions could not install`);
  }
  return issues;
}

async function main() {
  const options = parseArgs(process.argv.slice(2), ['out']);
  if (!options.out || options.out === true) {
    throw new Error('--out=<dir> is required');
  }
  const out = resolve(options.out);
  mkdirSync(out, { recursive: true });

  const packed = [];
  const problems = [];
  for (const pkg of publishablePackages()) {
    if (await fetchVersion(pkg.name, pkg.version)) {
      log.info(`${pkg.name}@${pkg.version} is already on npm, not packing`);
      continue;
    }

    const before = new Set(readdirSync(out));
    log.info(`Packing ${pkg.name}@${pkg.version}`);
    execFileSync('pnpm', ['pack', '--pack-destination', out], { cwd: pkg.dir, stdio: 'inherit' });
    const created = readdirSync(out).filter(file => file.endsWith('.tgz') && !before.has(file));
    if (created.length !== 1) {
      throw new Error(`Expected one new tarball for ${pkg.name}, found ${created.length}`);
    }

    const file = join(out, created[0]);
    const issues = checkPacked(pkg, packedManifest(file), packedFiles(file));
    if (issues.length > 0) {
      problems.push(...issues.map(issue => `${pkg.name}: ${issue}`));
    }
    packed.push({ name: pkg.name, version: pkg.version, dir: relative(ROOT, pkg.dir), file: created[0] });
  }

  if (problems.length > 0) {
    for (const problem of problems) {
      log.error(problem);
    }
    process.exit(1);
  }

  writeFileSync(join(out, PACK_MANIFEST), `${JSON.stringify({ head: gitHead(), packages: packed }, null, 2)}\n`);
  log.info(`Packed ${packed.length} package(s) into ${out}`);
}

main().catch(e => {
  log.error(e.message);
  process.exit(1);
});
