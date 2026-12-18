import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * CONTRIBUTING.md's "Releasing" section (DCMS-1585) quotes the root
 * `package.json`'s `release:version` / `release:plan` script bodies verbatim,
 * names the workflow that publishes, and tells contributors that commit
 * subjects become the release notes. Nothing previously caught drift between
 * the documented commands and the actual scripts (DCMS-1585: the doc had gone
 * stale, describing a manual `pnpm -r publish --publish-branch v4.beta` flow
 * that had long been replaced). This test pins both sides so a future change
 * to either the scripts or the docs fails CI instead of silently going stale.
 *
 * When this test fails: update whichever of CONTRIBUTING.md / package.json
 * scripts / the workflow changed, then update the expected strings below.
 */

const repoRoot = path.resolve(fileURLToPath(import.meta.url), '../../../../../../..');

const packageJsonPath = path.resolve(repoRoot, 'package.json');
const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf8')) as {
  scripts?: Record<string, string>,
};

const contributingMd = readFileSync(path.resolve(repoRoot, 'CONTRIBUTING.md'), 'utf8');

const expectedScripts = {
  'release:version': 'node scripts/release/version.mjs',
  'release:plan': 'node scripts/release/plan.mjs --tag=next --require-prerelease',
};

const releaseWorkflow = '.github/workflows/release-v4.yml';

describe('CONTRIBUTING.md Releasing section matches root package.json scripts (DCMS-1585)', () => {
  it('root package.json has the expected release script bodies', () => {
    const scripts = packageJson.scripts ?? {};
    expect(scripts['release:version']).toBe(expectedScripts['release:version']);
    expect(scripts['release:plan']).toBe(expectedScripts['release:plan']);
    // Publishing happens only in CI; a local publish script would bypass the staged-publish gate.
    expect(scripts.release).toBeUndefined();
  });

  it('CONTRIBUTING.md quotes the actual release:version and release:plan script bodies', () => {
    expect(contributingMd).toContain(expectedScripts['release:version']);
    expect(contributingMd).toContain(expectedScripts['release:plan']);
  });

  it('CONTRIBUTING.md tells contributors that commit subjects become the release notes', () => {
    expect(contributingMd).toMatch(/subjects are copied into the package\s+changelog/);
  });

  it('CONTRIBUTING.md names the release workflow, and that workflow exists', () => {
    expect(contributingMd).toContain(releaseWorkflow);
    expect(existsSync(path.resolve(repoRoot, releaseWorkflow))).toBe(true);
  });
});
