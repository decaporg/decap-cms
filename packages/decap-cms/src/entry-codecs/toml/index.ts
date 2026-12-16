import dayjs from 'dayjs';
import { isPlainObject } from 'lodash-es';
import { parse, stringify } from 'smol-toml';

import { sortKeys } from '@/core/formats/helpers';
import AssetProxy from '@/core/valueObjects/AssetProxy';

import type { CmsEntryCodec, CmsFormatterFunctions, CmsFrontmatterCodec } from '@/lib/util/index';
import type { Dayjs } from 'dayjs';

/**
 * `decap-cms/entry-codecs/toml` — the TOML entry codec
 * (`format: toml`, `.toml` files). Register with
 * `CMS.registerEntryCodec(tomlEntryCodec)`; the fat `/app`
 * entries do so out of the box. To use TOML as a frontmatter language, pass
 * `tomlFrontmatterCodec` to `createMarkdownEntryCodec`.
 */

// smol-toml's `stringify` has no replacer/sort hooks (the pre-fork tomlify
// ones), so replacements and key ordering are applied to a prepared copy of
// the data instead: dayjs values render with their stored format, AssetProxy
// values collapse to their path, and object keys are emitted in `sortedKeys`
// order (insertion order controls smol-toml's output order).
function prepare(value: unknown, sortedKeys: string[]): unknown {
  if (dayjs.isDayjs(value)) {
    return value.format((value as Dayjs & { _f?: string })._f);
  }
  if (value instanceof AssetProxy) {
    return `${value.path}`;
  }
  if (Array.isArray(value)) {
    return value.map(item => prepare(item, sortedKeys));
  }
  if (isPlainObject(value)) {
    const entries = Object.entries(value as object).sort(sortKeys(sortedKeys, ([key]) => key));
    return Object.fromEntries(entries.map(([key, item]) => [key, prepare(item, sortedKeys)]));
  }
  return value;
}

// smol-toml 1.9 returns tables without a prototype. The rest of the CMS
// expects ordinary objects (`value.constructor === Object`, turning a value into
// text), so the tables are copied into ones. `Object.fromEntries` defines keys
// such as `__proto__` as ordinary keys, as `JSON.parse` does. Dates and other
// values that have a prototype are kept as they are.
function toOrdinaryObjects(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(toOrdinaryObjects);
  }
  if (value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === null) {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, toOrdinaryObjects(item)]));
  }
  return value;
}

export const tomlFormatter: CmsFormatterFunctions = {
  fromFile(content: string) {
    return toOrdinaryObjects(parse(content));
  },

  toFile(data: object, sortedKeys: string[] = []) {
    let result = stringify(prepare(data, sortedKeys) as object);
    // smol-toml renders inline arrays with surrounding spaces (e.g. `[ "a", "b" ]`).
    // Normalize to compact spacing (`["a", "b"]`) and trim the trailing newline.
    result = result.replace(/= \[ /g, '= [').replace(/ \](?=\n|$)/g, ']');
    return result.replace(/\n$/, '');
  },
};

export const tomlEntryCodec: CmsEntryCodec = {
  name: 'toml',
  fileExtensions: ['toml'],
  defaultExtension: 'toml',
  formatter: tomlFormatter,
};

/** TOML as a frontmatter language (`+++` fences) for `createMarkdownEntryCodec`. */
export const tomlFrontmatterCodec: CmsFrontmatterCodec = {
  codec: tomlEntryCodec,
  delimiters: ['+++', '+++'],
};

export default tomlEntryCodec;
