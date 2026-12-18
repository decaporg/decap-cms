#!/usr/bin/env node

/**
 * Installs each packed tarball into a fresh project with the npm CLI, the way a site installs it,
 * and uses it.
 *
 *   node scripts/release/smoke.mjs --dir=<pack dir>
 *
 * - decap-cms: npm installs the tarball plus its required peers, then Vite bundles an entry that
 *   imports the root export. That exercises the `exports` map, the peer ranges and every module the
 *   default app pulls in, against the published file layout rather than the workspace's. The CDN
 *   bundle (`unpkg` / `jsdelivr` field) must be in the tarball too.
 * - @decap/cli: `decap --version` must print the version being released (it is stamped at build).
 * - Any other package: it must install.
 */

import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { logger, PACK_MANIFEST, parseArgs, ROOT } from './lib.mjs';

const log = logger('smoke');

/** The workspace's Vite range from the pnpm catalog, so the smoke build is reproducible. */
function catalogVersion(name) {
  const workspace = readFileSync(join(ROOT, 'pnpm-workspace.yaml'), 'utf8');
  const match = new RegExp(`^\\s+'?${name}'?:\\s*'([^']+)'`, 'm').exec(workspace);
  if (!match) {
    throw new Error(`No catalog entry for ${name} in pnpm-workspace.yaml`);
  }
  return match[1];
}

function project() {
  const dir = mkdtempSync(join(tmpdir(), 'decap-smoke-'));
  writeFileSync(
    join(dir, 'package.json'),
    `${JSON.stringify({ name: 'decap-smoke', private: true, type: 'module' })}\n`,
  );
  return dir;
}

function run(command, args, cwd) {
  return execFileSync(command, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
}

function npmInstall(cwd, specs) {
  run('npm', ['install', '--no-audit', '--no-fund', '--loglevel=error', ...specs], cwd);
}

function smokeCms(tarball, pkg) {
  const dir = project();
  try {
    npmInstall(dir, [tarball, `vite@${catalogVersion('vite')}`]);

    const installed = join(dir, 'node_modules', pkg.name);
    const manifest = JSON.parse(readFileSync(join(installed, 'package.json'), 'utf8'));
    const cdnBundle = join(installed, manifest.unpkg);
    if (!existsSync(cdnBundle) || statSync(cdnBundle).size < 100_000) {
      throw new Error(`CDN bundle ${manifest.unpkg} is missing or too small`);
    }

    writeFileSync(
      join(dir, 'index.html'),
      '<!doctype html><html><body><script type="module" src="/main.js"></script></body></html>\n',
    );
    writeFileSync(
      join(dir, 'main.js'),
      `import CMS, { init } from '${pkg.name}';\nwindow.DecapSmoke = { CMS, init };\n`,
    );
    run(join(dir, 'node_modules', '.bin', 'vite'), ['build', '--logLevel', 'error'], dir);
    log.info(`${pkg.name}@${pkg.version}: installed with npm and bundled with Vite`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function smokeCli(tarball, pkg) {
  const dir = project();
  try {
    npmInstall(dir, [tarball]);
    const printed = run(join(dir, 'node_modules', '.bin', 'decap'), ['--version'], dir).trim();
    if (!printed.includes(pkg.version)) {
      throw new Error(`decap --version printed "${printed}", expected ${pkg.version}`);
    }
    log.info(`${pkg.name}@${pkg.version}: installed with npm, decap --version prints ${printed}`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function smokeInstallOnly(tarball, pkg) {
  const dir = project();
  try {
    npmInstall(dir, [tarball]);
    log.info(`${pkg.name}@${pkg.version}: installed with npm`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const SMOKE = { 'decap-cms': smokeCms, '@decap/cli': smokeCli };

function main() {
  const options = parseArgs(process.argv.slice(2), ['dir']);
  if (!options.dir || options.dir === true) {
    throw new Error('--dir=<pack dir> is required');
  }
  const dir = resolve(options.dir);
  const { packages } = JSON.parse(readFileSync(join(dir, PACK_MANIFEST), 'utf8'));

  for (const pkg of packages) {
    (SMOKE[pkg.name] ?? smokeInstallOnly)(join(dir, pkg.file), pkg);
  }
}

try {
  main();
} catch (e) {
  log.error(e.message);
  process.exit(1);
}
