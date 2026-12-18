#!/usr/bin/env node

/**
 * Waits for the released versions to be public on npm, then checks what the registry serves.
 *
 *   node scripts/release/verify.mjs --dir=<pack dir> --tag=next [--wait=<minutes>] [--head=<sha>]
 *
 * With staged publishing a version becomes public only when a maintainer approves it, so this is
 * also the step that waits for that approval: up to `--wait` minutes (default 20), polling. When
 * it runs out, re-run the job after approving; it starts over and is safe to repeat.
 *
 * For every version in the pack manifest:
 * - no `catalog:` / `workspace:` specifier in the published manifest (the registry is the only
 *   place a wrong publish client shows; see issue #7979);
 * - an SLSA provenance attestation naming the commit the tarballs were packed from;
 * - `dist-tags[--tag]` is that version.
 *
 * npm serves a new version, its provenance and its dist-tag at different moments, minutes apart on
 * the v3 line, so all three are retried until the deadline; only a wrong value (not a missing one)
 * fails at once.
 */

import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import {
  delay,
  encodeName,
  fetchJson,
  fetchVersion,
  logger,
  PACK_MANIFEST,
  parseArgs,
  REGISTRY,
  unresolvedSpecifiers,
} from './lib.mjs';

const log = logger('verify');

const SLSA_PROVENANCE = 'https://slsa.dev/provenance/v1';
const POLL_MS = 30_000;
const REPORT_EVERY_MS = 5 * 60_000;

/** The commit the version's SLSA provenance names, or `{ pending }` while npm has not attached it. */
async function provenanceCommit(manifest, label) {
  const url = manifest.dist?.attestations?.url;
  if (!url) {
    return { pending: 'no attestations yet' };
  }
  const body = await fetchJson(url, `${label} attestations`);
  const provenance = (body?.attestations ?? []).find(attestation => attestation.predicateType === SLSA_PROVENANCE);
  if (!provenance) {
    return { pending: `no ${SLSA_PROVENANCE} attestation yet` };
  }
  const statement = JSON.parse(Buffer.from(provenance.bundle.dsseEnvelope.payload, 'base64').toString('utf8'));
  const dependencies = statement.predicate?.buildDefinition?.resolvedDependencies ?? [];
  const commit = dependencies.map(dependency => dependency.digest?.gitCommit).find(Boolean);
  return commit ? { commit } : { broken: 'provenance names no git commit' };
}

/** `{ ok }`, `{ pending: reason }` (npm may still catch up) or `{ broken: reasons }` (it will not). */
async function check(pkg, context) {
  const label = `${pkg.name}@${pkg.version}`;
  const manifest = await fetchVersion(pkg.name, pkg.version);
  if (!manifest) {
    return { pending: 'not public yet (staged versions need approval on npmjs.com)' };
  }

  const unresolved = unresolvedSpecifiers(manifest);
  if (unresolved.length > 0) {
    return { broken: unresolved.map(found => `unresolved specifier ${found}`) };
  }

  const provenance = await provenanceCommit(manifest, label);
  if (provenance.broken) {
    return { broken: [provenance.broken] };
  }
  if (provenance.commit && provenance.commit !== context.head) {
    return { broken: [`provenance names commit ${provenance.commit}, expected ${context.head}`] };
  }
  if (provenance.pending) {
    return { pending: provenance.pending };
  }

  const tags = await fetchJson(`${REGISTRY}/-/package/${encodeName(pkg.name)}/dist-tags`, `${pkg.name} dist-tags`);
  if (tags?.[context.tag] !== pkg.version) {
    return { pending: `dist-tags.${context.tag} is ${tags?.[context.tag] ?? 'unset'}` };
  }
  return { ok: true };
}

async function main() {
  const options = parseArgs(process.argv.slice(2), ['dir', 'tag', 'wait', 'head']);
  if (!options.dir || options.dir === true || !options.tag || options.tag === true) {
    throw new Error('--dir=<pack dir> and --tag=<dist-tag> are required');
  }
  const manifest = JSON.parse(readFileSync(join(resolve(options.dir), PACK_MANIFEST), 'utf8'));
  const context = { tag: options.tag, head: typeof options.head === 'string' ? options.head : manifest.head };
  const deadline = Date.now() + Number(options.wait ?? 20) * 60_000;

  let remaining = manifest.packages;
  let lastReport = 0;
  while (remaining.length > 0) {
    const pending = [];
    for (const pkg of remaining) {
      const result = await check(pkg, context);
      if (result.broken) {
        for (const reason of result.broken) {
          log.error(`${pkg.name}@${pkg.version}: ${reason}`);
        }
        process.exit(1);
      }
      if (result.pending) {
        pending.push({ pkg, reason: result.pending });
      } else {
        log.info(`${pkg.name}@${pkg.version}: public, provenance from ${context.head}, tagged ${context.tag}`);
      }
    }
    remaining = pending.map(({ pkg }) => pkg);
    if (remaining.length === 0) {
      break;
    }

    if (Date.now() >= deadline) {
      for (const { pkg, reason } of pending) {
        log.error(`${pkg.name}@${pkg.version}: ${reason}`);
      }
      log.error('Gave up waiting. Approve any staged version on npmjs.com, then re-run this job.');
      process.exit(1);
    }
    if (Date.now() - lastReport >= REPORT_EVERY_MS) {
      for (const { pkg, reason } of pending) {
        log.info(`waiting for ${pkg.name}@${pkg.version}: ${reason}`);
      }
      lastReport = Date.now();
    }
    await delay(POLL_MS);
  }
}

main().catch(e => {
  log.error(e.message);
  process.exit(1);
});
