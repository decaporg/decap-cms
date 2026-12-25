import attempt from 'lodash/attempt';
import chunk from 'lodash/chunk';
import flatten from 'lodash/flatten';
import isEmpty from 'lodash/isEmpty';
import isError from 'lodash/isError';
import pick from 'lodash/pick';
import uniq from 'lodash/uniq';
import sortBy from 'lodash/sortBy';
import get from 'lodash/get';
import set from 'lodash/set';
import escapeRegExp from 'lodash/escapeRegExp';
import { List, fromJS, Set } from 'immutable';
import * as fuzzy from 'fuzzy';
import {
  localForage,
  Cursor,
  CURSOR_COMPATIBILITY_SYMBOL,
  getPathDepth,
  blobToFileObj,
  asyncLock,
  EDITORIAL_WORKFLOW_ERROR,
} from 'decap-cms-lib-util';
import { extname, dirname } from 'path';
import { stringTemplate } from 'decap-cms-lib-widgets';

import { resolveFormat } from './formats/formats';
import { selectUseWorkflow } from './reducers/config';
import { selectMediaFilePath, selectEntry } from './reducers/entries';
import { selectIntegration } from './reducers/integrations';
import {
  selectEntrySlug,
  selectEntryPath,
  selectFileEntryLabel,
  selectAllowNewEntries,
  selectAllowDeletion,
  selectFolderEntryExtension,
  selectInferredField,
  selectMediaFolders,
  selectFieldsComments,
  selectHasMetaPath,
  selectRejectsSlugCollisions,
  selectEntryCollectionTitle,
  selectField,
} from './reducers/collections';
import { createEntry } from './valueObjects/Entry';
import { sanitizeChar } from './lib/urlHelper';
import { getBackend, getEditorApi, invokeEvent, registerFieldAction } from './lib/registry';
import {
  commitMessageFormatter,
  getSlugFormatter,
  previewUrlFormatter,
  slugByteBudget,
  truncateSlug,
  utf8ByteLength,
} from './lib/formatters';
import { getOrderNumbers } from './lib/entryOrder';
import { status } from './constants/publishModes';
import { FOLDER, FILES } from './constants/collectionTypes';
import { selectCustomPath } from './reducers/entryDraft';
import {
  getI18nFilesDepth,
  getI18nFiles,
  hasI18n,
  getFilePaths,
  getI18nFilesToDelete,
  getI18nEntry,
  groupEntries,
  getI18nDataFiles,
  getI18nBackup,
  formatI18nBackup,
  getI18nInfo,
  duplicateI18nFields,
  I18N_STRUCTURE,
} from './lib/i18n';

import type { I18nInfo } from './lib/i18n';
import type AssetProxy from './valueObjects/AssetProxy';
import type {
  CmsConfig,
  EntryMap,
  FilterRule,
  EntryDraft,
  Collection,
  Collections,
  CollectionFile,
  State,
  EntryField,
  Entry,
} from './types/redux';
import type { EntryValue } from './valueObjects/Entry';
import type {
  Implementation as BackendImplementation,
  DisplayURL,
  ImplementationEntry,
  Credentials,
  User,
  AsyncLock,
  UnpublishedEntry,
  DataFile,
  UnpublishedEntryDiff,
  Note,
  IssueChange,
} from 'decap-cms-lib-util';
import type { Map } from 'immutable';

const { extractTemplateVars, dateParsers, expandPath } = stringTemplate;

function updateAssetProxies(
  assetProxies: AssetProxy[],
  config: CmsConfig,
  collection: Collection,
  entryDraft: EntryDraft,
  path: string,
) {
  assetProxies.map(asset => {
    // update media files path based on entry path
    const oldPath = asset.path;
    const newPath = selectMediaFilePath(
      config,
      collection,
      entryDraft.get('entry').set('path', path),
      oldPath,
      asset.field,
    );
    asset.path = newPath;
  });
}

export class LocalStorageAuthStore {
  storageKey = 'decap-cms-user';

  retrieve() {
    const data = window.localStorage.getItem(this.storageKey);
    return data && JSON.parse(data);
  }

  store(userData: unknown) {
    window.localStorage.setItem(this.storageKey, JSON.stringify(userData));
  }

  logout() {
    window.localStorage.removeItem(this.storageKey);
  }
}

function getEntryBackupKey(collectionName?: string, slug?: string) {
  const baseKey = 'backup';
  if (!collectionName) {
    return baseKey;
  }
  const suffix = slug ? `.${slug}` : '';
  return `${baseKey}.${collectionName}${suffix}`;
}

function getEntryField(field: string, entry: EntryValue) {
  const value = get(entry.data, field);
  if (value) {
    return String(value);
  } else {
    const firstFieldPart = field.split('.')[0];
    if (entry[firstFieldPart as keyof EntryValue]) {
      // allows searching using entry.slug/entry.path etc.
      return entry[firstFieldPart as keyof EntryValue];
    } else {
      return '';
    }
  }
}

export function extractSearchFields(searchFields: string[]) {
  return (entry: EntryValue) =>
    searchFields.reduce((acc, field) => {
      const value = getEntryField(field, entry);
      if (value) {
        return `${acc} ${value}`;
      } else {
        return acc;
      }
    }, '');
}

export function expandSearchEntries(entries: EntryValue[], searchFields: string[]) {
  // expand the entries for the purpose of the search
  const expandedEntries = entries.reduce((acc, e) => {
    const expandedFields = searchFields.reduce((acc, f) => {
      const fields = expandPath({ data: e.data, path: f });
      acc.push(...fields);
      return acc;
    }, [] as string[]);

    for (let i = 0; i < expandedFields.length; i++) {
      acc.push({ ...e, field: expandedFields[i] });
    }

    return acc;
  }, [] as (EntryValue & { field: string })[]);

  return expandedEntries;
}

export function mergeExpandedEntries(entries: (EntryValue & { field: string })[]) {
  // merge the search results by slug and only keep data that matched the search
  const fields = entries.map(f => f.field);
  const arrayPaths: Record<string, Set<string>> = {};

  const merged = entries.reduce((acc, e) => {
    if (!acc[e.slug]) {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { field, ...rest } = e;
      acc[e.slug] = rest;
      arrayPaths[e.slug] = Set();
    }

    const nestedFields = e.field.split('.');
    let value = acc[e.slug].data;
    for (let i = 0; i < nestedFields.length; i++) {
      value = value[nestedFields[i]];
      if (Array.isArray(value)) {
        const path = nestedFields.slice(0, i + 1).join('.');
        arrayPaths[e.slug] = arrayPaths[e.slug].add(path);
      }
    }

    return acc;
  }, {} as Record<string, EntryValue>);

  // this keeps the search score sorting order designated by the order in entries
  // and filters non matching items
  Object.keys(merged).forEach(slug => {
    const data = merged[slug].data;
    for (const path of arrayPaths[slug].toArray()) {
      const array = get(data, path) as unknown[];
      const filtered = array.filter((_, index) => {
        return fields.some(f => `${f}.`.startsWith(`${path}.${index}.`));
      });
      filtered.sort((a, b) => {
        const indexOfA = array.indexOf(a);
        const indexOfB = array.indexOf(b);
        const pathOfA = `${path}.${indexOfA}.`;
        const pathOfB = `${path}.${indexOfB}.`;

        const matchingFieldIndexA = fields.findIndex(f => `${f}.`.startsWith(pathOfA));
        const matchingFieldIndexB = fields.findIndex(f => `${f}.`.startsWith(pathOfB));

        return matchingFieldIndexA - matchingFieldIndexB;
      });

      set(data, path, filtered);
    }
  });

  return Object.values(merged);
}

const MIN_FIELD_SEARCH_LENGTH = 2;

function containsTerm(value: unknown, pattern: RegExp): boolean {
  if (typeof value === 'string' || typeof value === 'number') {
    return pattern.test(String(value));
  }
  if (value && typeof value === 'object') {
    return Object.values(value).some(item => containsTerm(item, pattern));
  }
  return false;
}

function sortByScore(a: fuzzy.FilterResult<EntryValue>, b: fuzzy.FilterResult<EntryValue>) {
  if (a.score > b.score) return -1;
  if (a.score < b.score) return 1;
  return 0;
}

export function slugFromCustomPath(collection: Collection, customPath: string) {
  return selectEntrySlug(collection, customPath) as string;
}

interface AuthStore {
  retrieve: () => User;
  store: (user: User) => void;
  logout: () => void;
}

interface BackendOptions {
  backendName: string;
  config: CmsConfig;
  authStore?: AuthStore;
}

export interface MediaFile {
  name: string;
  id: string;
  size?: number;
  displayURL?: DisplayURL;
  path: string;
  draft?: boolean;
  url?: string;
  file?: File;
  field?: EntryField;
}

interface BackupEntry {
  raw: string;
  path: string;
  mediaFiles: MediaFile[];
  i18n?: Record<string, { raw: string }>;
}

interface PersistArgs {
  config: CmsConfig;
  collection: Collection;
  entryDraft: EntryDraft;
  assetProxies: AssetProxy[];
  usedSlugs: List<string>;
  unpublished?: boolean;
  status?: string;
}

interface ImplementationInitOptions {
  useWorkflow: boolean;
  updateUserCredentials: (credentials: Credentials) => void;
  retrieveUserCredentials: () => Credentials | null;
  initialWorkflowStatus: string;
  /** A session gone for good mid-session: core logs out and shows `message` once. */
  onSessionInvalid: (message: string) => void;
}

type SessionInvalidListener = (message: string) => void;
// An array, not a Set: `Set` in this module is Immutable's.
let sessionInvalidListeners: SessionInvalidListener[] = [];

/** The backend is built outside React and Redux, so the app subscribes here. */
export function subscribeToSessionInvalid(listener: SessionInvalidListener) {
  sessionInvalidListeners.push(listener);
  return () => {
    sessionInvalidListeners = sessionInvalidListeners.filter(l => l !== listener);
  };
}

type Implementation = BackendImplementation & {
  init: (config: CmsConfig, options: ImplementationInitOptions) => Implementation;

  startNotesPolling?: (
    collection: string,
    slug: string,
    callbacks: {
      onUpdate?: (notes: Note[], changes: IssueChange[]) => void;
      onChange?: (change: IssueChange) => void;
    },
  ) => Promise<void>;
  stopNotesPolling?: (collection: string, slug: string) => Promise<void>;
  refreshNotesNow?: (collection: string, slug: string) => Promise<void>;
};

function prepareMetaPath(path: string, collection: Collection) {
  if (!selectHasMetaPath(collection)) {
    return path;
  }
  const dir = dirname(path);
  return dir.slice(collection.get('folder')!.length + 1) || '/';
}

// Whether a moved entry takes the rest of its folder along: the backends then
// move every file in the folder the entry leaves. That is the legacy nested
// layout (`subfolders`, on by default), where an entry's folder holds the
// entry and its media. An entry directly in the collection folder shares that
// folder with every other entry, so moving it must not move the collection.
function movesEntryFolder(collection: Collection, path: string) {
  const nested = collection.get('nested');
  if (!nested || nested.get('subfolders') === false) {
    return false;
  }
  const folder = collection.get('folder') || '';
  const dir = dirname(path);
  return dir !== '.' && dir !== folder;
}

function collectionDepth(collection: Collection) {
  let depth;
  depth =
    collection.get('nested')?.get('depth') || getPathDepth(collection.get('path', '') as string);

  if (hasI18n(collection)) {
    depth = getI18nFilesDepth(collection, depth);
  }

  return depth;
}

function i18nRulestring(
  collection: Collection,
  { defaultLocale, structure }: I18nInfo,
  locale: string = defaultLocale,
): string {
  if (structure === I18N_STRUCTURE.MULTIPLE_FOLDERS) {
    return collectionRuleString(collection, `${locale}/`);
  }

  const ruleString = collectionRuleString(collection);
  if (structure === I18N_STRUCTURE.MULTIPLE_FILES) {
    return `${ruleString}\\.${locale}\\..*`;
  }

  return ruleString;
}

function collectionRuleString(collection: Collection, localeFolder = ''): string {
  const path = collection.get('path', '');
  if (!path && !localeFolder) {
    return '';
  }
  return `${escapeRegExp(collection.get('folder'))}/${localeFolder}${path}`.replace(
    /{{.*}}/gm,
    '(.*)',
  );
}

function collectionRegex(collection: Collection): RegExp | undefined {
  const ruleString = hasI18n(collection)
    ? i18nRulestring(collection, getI18nInfo(collection) as I18nInfo)
    : collectionRuleString(collection);

  return ruleString ? new RegExp(ruleString) : undefined;
}

/**
 * The same selector as `collectionRegex`, for the i18n locales it leaves out,
 * so a caching backend can warm them for the editor. Built from the same rule
 * string so the two cannot drift; undefined when there is nothing extra.
 */
function localeSiblingRegex(collection: Collection): RegExp | undefined {
  if (!hasI18n(collection)) {
    return undefined;
  }

  const i18n = getI18nInfo(collection) as I18nInfo;
  const { structure, defaultLocale, locales } = i18n;

  if (structure === I18N_STRUCTURE.SINGLE_FILE) {
    return undefined;
  }

  const siblings = (locales || []).filter(locale => locale !== defaultLocale);
  if (siblings.length === 0) {
    return undefined;
  }

  const ruleString = i18nRulestring(
    collection,
    i18n,
    `(?:${siblings.map(escapeRegExp).join('|')})`,
  );

  return ruleString ? new RegExp(ruleString) : undefined;
}

export function safeEntryLabel(collection: Collection, entry: EntryMap) {
  try {
    return selectEntryCollectionTitle(collection, entry);
  } catch {
    return undefined;
  }
}

export class Backend {
  implementation: Implementation;
  backendName: string;
  config: CmsConfig;
  authStore?: AuthStore;
  user?: User | null;
  backupSync: AsyncLock;

  constructor(implementation: Implementation, { backendName, authStore, config }: BackendOptions) {
    // We can't reliably run this on exit, so we do cleanup on load.
    this.deleteAnonymousBackup();
    this.config = config;
    this.implementation = implementation.init(this.config, {
      useWorkflow: selectUseWorkflow(this.config),
      updateUserCredentials: this.updateUserCredentials,
      retrieveUserCredentials: this.retrieveUserCredentials,
      initialWorkflowStatus: status.first(),
      onSessionInvalid: (message: string) =>
        sessionInvalidListeners.forEach(listener => listener(message)),
    });
    this.backendName = backendName;
    this.authStore = authStore;
    if (this.implementation === null) {
      throw new Error('Cannot instantiate a Backend with no implementation');
    }
    this.backupSync = asyncLock();

    // Optional, duck-typed: a backend that works with the open entry (the
    // Decap Turbo editor bridge) receives the editor API and the field-action
    // registry here, so it needs no dependency on decap-cms-core.
    const editor = getEditorApi();
    const attachable = this.implementation as Implementation & {
      attachEditor?: (options: { editor: unknown; registerFieldAction: unknown }) => void;
    };
    if (editor && typeof attachable.attachEditor === 'function') {
      attachable.attachEditor({ editor, registerFieldAction });
    }
  }

  async status() {
    const attempts = 3;
    let status: {
      auth: { status: boolean };
      api: { status: boolean; statusPage: string };
    } = {
      auth: { status: true },
      api: { status: true, statusPage: '' },
    };
    for (let i = 1; i <= attempts; i++) {
      status = await this.implementation.status();
      // return on first success
      if (Object.values(status).every(s => s.status === true)) {
        return status;
      } else {
        await new Promise(resolve => setTimeout(resolve, i * 1000));
      }
    }
    return status;
  }

  currentUser() {
    if (this.user) {
      return this.user;
    }
    const stored = this.authStore!.retrieve();
    if (stored && stored.backendName === this.backendName) {
      return Promise.resolve(this.implementation.restoreUser(stored)).then(user => {
        this.user = { ...user, backendName: this.backendName };
        // return confirmed/rehydrated user object instead of stored
        this.authStore!.store(this.user as User);
        return this.user;
      });
    }
    return Promise.resolve(null);
  }

  isGitBackend() {
    return this.implementation.isGitBackend?.() || false;
  }

  updateUserCredentials = (updatedCredentials: Credentials) => {
    const storedUser = this.authStore!.retrieve();
    if (storedUser && storedUser.backendName === this.backendName) {
      this.user = { ...storedUser, ...updatedCredentials };
      this.authStore!.store(this.user as User);
      return this.user;
    }
  };

  /** The stored user as it is now: another tab may have rotated single-use tokens. */
  retrieveUserCredentials = (): Credentials | null => {
    const storedUser = this.authStore?.retrieve();
    return storedUser && storedUser.backendName === this.backendName ? storedUser : null;
  };

  authComponent() {
    return this.implementation.authComponent();
  }

  authenticate(credentials: Credentials) {
    return this.implementation.authenticate(credentials).then(user => {
      this.user = { ...user, backendName: this.backendName };
      if (this.authStore) {
        this.authStore.store(this.user as User);
      }
      return this.user;
    });
  }

  async logout() {
    try {
      await this.implementation.logout();
    } catch (e) {
      console.warn('Error during logout', e.message);
    } finally {
      this.user = null;
      if (this.authStore) {
        this.authStore.logout();
      }
    }
  }

  getToken = () => this.implementation.getToken();

  async entryExist(collection: Collection, path: string, slug: string, useWorkflow: boolean) {
    const unpublishedEntry =
      useWorkflow &&
      (await this.implementation
        .unpublishedEntry({ collection: collection.get('name'), slug })
        .catch(error => {
          if (error.name === EDITORIAL_WORKFLOW_ERROR && error.notUnderEditorialWorkflow) {
            return Promise.resolve(false);
          }
          return Promise.reject(error);
        }));

    if (unpublishedEntry) return unpublishedEntry;

    // A translation may exist even when the default locale does not.
    const paths = hasI18n(collection)
      ? getFilePaths(collection, selectFolderEntryExtension(collection), path, slug)
      : [path];
    for (const filePath of paths) {
      const publishedEntry = await this.implementation
        .getEntry(filePath)
        .then(result => result?.data)
        .catch((error: Error & { status?: number }) => {
          // An unknown read error must not turn a taken slug into an apparent miss.
          if (error?.status === 404) return false;
          throw error;
        });
      if (publishedEntry) return publishedEntry;
    }

    return false;
  }

  async slugExists(
    collection: Collection,
    config: CmsConfig,
    usedSlugs: List<string>,
    slug: string,
  ) {
    return (
      usedSlugs.includes(slug) ||
      this.entryExist(
        collection,
        selectEntryPath(collection, slug) as string,
        slug,
        selectUseWorkflow(config),
      )
    );
  }

  async assertNoSlugCollision(
    collection: Collection,
    config: CmsConfig,
    usedSlugs: List<string>,
    slug: string,
  ) {
    if (await this.slugExists(collection, config, usedSlugs, slug)) {
      const path = selectEntryPath(collection, slug) as string;
      throw new Error(`An entry already exists at "${path}". Change the entry identifier or path.`);
    }
  }

  async generateUniqueSlug(
    collection: Collection,
    entryData: Map<string, unknown>,
    config: CmsConfig,
    usedSlugs: List<string>,
    customPath: string | undefined,
  ) {
    const slugConfig = config.slug;
    let formatSlug: (suffix?: string) => string;
    // Capped in bytes, not characters: refs are limited to 255 bytes. Not for a
    // custom path, which must keep matching the path the editor typed.
    let maxBytes = Infinity;
    if (customPath) {
      const slug = slugFromCustomPath(collection, customPath);
      formatSlug = (suffix = '') => `${slug}${suffix}`;
    } else {
      maxBytes = slugByteBudget(collection, config);
      formatSlug = getSlugFormatter(collection, entryData, slugConfig);
    }
    // Over the cap, the slug in front of the suffix gives way, so the suffix stays distinct
    function fitSlug(suffix = '') {
      const slug = formatSlug(suffix);
      return utf8ByteLength(slug) > maxBytes
        ? `${truncateSlug(slug, maxBytes - utf8ByteLength(suffix), slugConfig)}${suffix}`
        : slug;
    }
    let uniqueSlug = fitSlug();
    const isIndexFile = Boolean(customPath && collection.getIn(['meta', 'path', 'index_file']));
    if (isIndexFile || selectRejectsSlugCollisions(collection)) {
      await this.assertNoSlugCollision(collection, config, usedSlugs, uniqueSlug);
      return uniqueSlug;
    }

    let i = 1;
    while (await this.slugExists(collection, config, usedSlugs, uniqueSlug)) {
      uniqueSlug = fitSlug(`${sanitizeChar(' ', slugConfig)}${i++}`);
    }
    return uniqueSlug;
  }

  async entrySlugsForCollectionLimit(
    collection: Collection,
    config: CmsConfig,
    usedSlugs: List<string>,
  ) {
    const publishedEntries = await this.listAllEntries(collection);
    let entrySlugs = Set<string>(publishedEntries.map(entry => entry.slug)).union(usedSlugs);

    if (selectUseWorkflow(config)) {
      const unpublishedEntryIds = await this.implementation.unpublishedEntries();
      const unpublishedEntries = await Promise.all(
        unpublishedEntryIds.map(id => this.implementation.unpublishedEntry({ id })),
      );
      const collectionName = collection.get('name');

      unpublishedEntries.forEach(entry => {
        if (entry.collection === collectionName) {
          entrySlugs = entrySlugs.add(entry.slug);
        }
      });
    }

    return entrySlugs;
  }

  processEntries(loadedEntries: ImplementationEntry[], collection: Collection) {
    const entries = loadedEntries.map(loadedEntry =>
      createEntry(
        collection.get('name'),
        selectEntrySlug(collection, loadedEntry.file.path),
        loadedEntry.file.path,
        {
          raw: loadedEntry.data || '',
          label: loadedEntry.file.label,
          author: loadedEntry.file.author,
          updatedOn: loadedEntry.file.updatedOn,
          meta: { path: prepareMetaPath(loadedEntry.file.path, collection) },
        },
      ),
    );

    const formattedEntries = entries.map(this.entryWithFormat(collection));

    // Group i18n entries before filtering them, so that the filter is matched against
    // the default locale data of a single, merged entry. Notably, entries of a
    // `single_file` structure collection keep their data nested under a locale key
    // until they're grouped, so a filter would never match anything.
    const groupedEntries = hasI18n(collection)
      ? groupEntries(collection, selectFolderEntryExtension(collection), formattedEntries)
      : formattedEntries;

    // If this collection has a "filter" property, filter entries accordingly
    const collectionFilter = collection.get('filter');
    return collectionFilter
      ? this.filterEntries({ entries: groupedEntries }, collectionFilter)
      : groupedEntries;
  }

  async listEntries(collection: Collection) {
    const extension = selectFolderEntryExtension(collection);
    let listMethod: () => Promise<ImplementationEntry[]>;
    const collectionType = collection.get('type');
    if (collectionType === FOLDER) {
      listMethod = () => {
        const depth = collectionDepth(collection);
        return this.implementation.entriesByFolder(
          collection.get('folder') as string,
          extension,
          depth,
        );
      };
    } else if (collectionType === FILES) {
      const files = collection
        .get('files')!
        .map(collectionFile => ({
          path: collectionFile!.get('file'),
          label: collectionFile!.get('label'),
        }))
        .toArray();
      listMethod = () => this.implementation.entriesByFiles(files);
    } else {
      throw new Error(`Unknown collection type: ${collectionType}`);
    }

    const loadedEntries = await listMethod();
    /*
          Wrap cursors so we can tell which collection the cursor is
          from. This is done to prevent traverseCursor from requiring a
          `collection` argument.
        */
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    const cursor = Cursor.create(loadedEntries[CURSOR_COMPATIBILITY_SYMBOL]).wrapData({
      cursorType: 'collectionEntries',
      collection,
    });
    return {
      entries: this.processEntries(loadedEntries, collection),
      pagination: cursor.meta?.get('page'),
      cursor,
    };
  }

  async getNotes(collection: string, slug: string): Promise<Note[]> {
    if (typeof this.implementation.getNotes === 'function') {
      return this.implementation.getNotes(collection, slug);
    }

    // If backend doesn't support notes, return empty array
    console.warn(`Backend '${this.backendName}' does not support notes`);
    return [];
  }

  async addNote(
    collection: string,
    slug: string,
    note: Omit<Note, 'id'>,
    entryTitle?: string,
  ): Promise<Note> {
    if (typeof this.implementation.addNote === 'function') {
      return this.implementation.addNote(collection, slug, note, entryTitle);
    }

    throw new Error(`Backend '${this.backendName}' does not support adding notes`);
  }

  async updateNote(
    collection: string,
    slug: string,
    noteId: string,
    updates: Partial<Note>,
  ): Promise<Note> {
    if (typeof this.implementation.updateNote === 'function') {
      return this.implementation.updateNote(collection, slug, noteId, updates);
    }

    throw new Error(`Backend '${this.backendName}' does not support updating notes`);
  }

  async deleteNote(collection: string, slug: string, noteId: string): Promise<void> {
    if (typeof this.implementation.deleteNote === 'function') {
      return this.implementation.deleteNote(collection, slug, noteId);
    }

    throw new Error(`Backend '${this.backendName}' does not support deleting notes`);
  }

  async toggleNoteResolution(collection: string, slug: string, noteId: string): Promise<Note> {
    if (typeof this.implementation.toggleNoteResolution === 'function') {
      return this.implementation.toggleNoteResolution(collection, slug, noteId);
    }

    throw new Error(`Backend '${this.backendName}' does not support toggling note resolution`);
  }

  async startNotesPolling(
    collection: string,
    slug: string,
    callbacks: {
      onUpdate?: (notes: Note[], changes: IssueChange[]) => void;
      onChange?: (change: IssueChange) => void;
    },
  ): Promise<void> {
    if (!this.implementation.startNotesPolling) {
      console.warn('Backend does not support notes polling');
      return;
    }
    return this.implementation.startNotesPolling(collection, slug, callbacks);
  }

  async stopNotesPolling(collection: string, slug: string): Promise<void> {
    if (typeof this.implementation.stopNotesPolling === 'function') {
      return this.implementation.stopNotesPolling(collection, slug);
    }
  }

  async refreshNotesNow(collection: string, slug: string): Promise<void> {
    if (typeof this.implementation.refreshNotesNow === 'function') {
      return this.implementation.refreshNotesNow(collection, slug);
    }
    // Fallback: just reload notes without polling
    console.warn(`Backend '${this.backendName}' does not support manual refresh`);
  }

  reopenIssueForUnpublishedEntry(collection: string, slug: string) {
    if (typeof this.implementation.reopenIssueForUnpublishedEntry === 'function') {
      return this.implementation.reopenIssueForUnpublishedEntry(collection, slug);
    }
    // If backend doesn't support this, silently skip
    return Promise.resolve();
  }

  async getPRMetadata(
    collection: string,
    slug: string,
  ): Promise<{
    id: string;
    url: string;
    author: string;
    createdAt: string;
  } | null> {
    if (typeof this.implementation.getPRMetadata === 'function') {
      return this.implementation.getPRMetadata(collection, slug);
    }

    return null;
  }

  // The same as listEntries, except that if a cursor with the "next"
  // action available is returned, it calls "next" on the cursor and
  // repeats the process. Once there is no available "next" action, it
  // returns all the collected entries. Used to retrieve all entries
  // for local searches and queries.
  async listAllEntries(collection: Collection, searchTerm?: string) {
    if (collection.get('folder') && this.implementation.allEntriesByFolder) {
      const depth = collectionDepth(collection);
      const extension = selectFolderEntryExtension(collection);
      return this.implementation
        .allEntriesByFolder(
          collection.get('folder') as string,
          extension,
          depth,
          collectionRegex(collection),
          searchTerm,
          // The locales this listing leaves out, for a caching backend to warm.
          localeSiblingRegex(collection),
        )
        .then(entries => this.processEntries(entries, collection));
    }

    const response = await this.listEntries(collection);
    const { entries } = response;
    let { cursor } = response;
    while (cursor && cursor.actions!.includes('next')) {
      const { entries: newEntries, cursor: newCursor } = await this.traverseCursor(cursor, 'next');
      entries.push(...newEntries);
      cursor = newCursor;
    }
    return entries;
  }

  async search(collections: Collection[], searchTerm: string) {
    // Perform a local search by requesting all entries. For each
    // collection, load it, search, and call onCollectionResults with
    // its results.
    const errors: Error[] = [];
    const searchesEntryBody = this.implementation.searchesEntryBody === true;
    const collectionEntriesRequests = collections
      .map(async collection => {
        const summary = collection.get('summary', '') as string;
        const summaryFields = extractTemplateVars(summary);

        // TODO: pass search fields in as an argument
        let searchFields: (string | null | undefined)[] = [];

        if (collection.get('type') === FILES) {
          collection.get('files')?.forEach(f => {
            const topLevelFields = f!
              .get('fields')
              .map(f => f!.get('name'))
              .toArray();
            searchFields = [...searchFields, ...topLevelFields];
          });
        } else {
          searchFields = [
            selectInferredField(collection, 'title'),
            selectInferredField(collection, 'shortTitle'),
            selectInferredField(collection, 'author'),
            ...summaryFields.map(elem => {
              if (dateParsers[elem]) {
                return selectInferredField(collection, 'date');
              }
              return elem;
            }),
          ];
          // fuzzy.filter is subsequence matching, so a long body matches almost
          // any short term. A backend that already matched the body
          // server-side opts in so this pass does not drop its hits.
          if (searchesEntryBody) {
            searchFields.push('body');
          }
        }
        const filteredSearchFields = searchFields.filter(Boolean) as string[];
        const collectionEntries = await this.listAllEntries(collection, searchTerm);
        const matches = fuzzy
          .filter(searchTerm, collectionEntries, {
            extract: extractSearchFields(uniq(filteredSearchFields)),
          })
          .filter(({ score }) => score > 5);

        // The fields above drive the ranking, but a term can sit in any other
        // field, including the body and values inside lists and objects. Those
        // entries are found by a plain substring match and listed after the
        // ranked ones. Unlike fuzzy matching, a substring match doesn't hit a
        // long body just because it contains the term's letters in order.
        // A single character would match nearly every entry, so it skips this
        // pass and is matched against the fields above only.
        const term = searchTerm.trim();
        const matched = new WeakSet(matches.map(m => m.original));
        const pattern = new RegExp(escapeRegExp(term), 'i');
        const fieldMatches =
          [...term].length < MIN_FIELD_SEARCH_LENGTH
            ? []
            : collectionEntries.filter(
                entry => !matched.has(entry) && containsTerm(entry.data, pattern),
              );
        return { matches, fieldMatches };
      })
      .map(p =>
        p.catch(err => {
          errors.push(err);
          return {
            matches: [] as fuzzy.FilterResult<EntryValue>[],
            fieldMatches: [] as EntryValue[],
          };
        }),
      );

    const results = await Promise.all(collectionEntriesRequests);

    if (errors.length > 0) {
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-ignore
      throw new Error({ message: 'Errors occurred while searching entries locally!', errors });
    }

    const hits = flatten(results.map(r => r.matches))
      .sort(sortByScore)
      .map((f: fuzzy.FilterResult<EntryValue>) => f.original);
    return { entries: [...hits, ...flatten(results.map(r => r.fieldMatches))] };
  }

  async query(
    collection: Collection,
    searchFields: string[],
    searchTerm: string,
    file?: string,
    limit?: number,
  ) {
    let entries = await this.listAllEntries(collection);
    if (file) {
      entries = entries.filter(e => e.slug === file);
    }

    const expandedEntries = expandSearchEntries(entries, searchFields);

    let hits = fuzzy
      .filter(searchTerm, expandedEntries, {
        extract: entry => {
          return getEntryField(entry.field, entry);
        },
      })
      .sort(sortByScore)
      .map(f => f.original);

    if (limit !== undefined && limit > 0) {
      hits = hits.slice(0, limit);
    }

    const merged = mergeExpandedEntries(hits);
    return { query: searchTerm, hits: merged };
  }

  traverseCursor(cursor: Cursor, action: string) {
    const [data, unwrappedCursor] = cursor.unwrapData();
    // TODO: stop assuming all cursors are for collections
    const collection = data.get('collection') as Collection;
    return this.implementation!.traverseCursor!(unwrappedCursor, action).then(
      async ({ entries, cursor: newCursor }) => ({
        entries: this.processEntries(entries, collection),
        cursor: Cursor.create(newCursor).wrapData({
          cursorType: 'collectionEntries',
          collection,
        }),
      }),
    );
  }

  async getLocalDraftBackup(collection: Collection, slug: string) {
    const key = getEntryBackupKey(collection.get('name'), slug);
    const backup = await localForage.getItem<BackupEntry>(key);
    if (!backup || !backup.raw.trim()) {
      return {};
    }
    const { raw, path } = backup;
    let { mediaFiles = [] } = backup;

    mediaFiles = mediaFiles.map(file => {
      // de-serialize the file object
      if (file.file) {
        return { ...file, url: URL.createObjectURL(file.file) };
      }
      return file;
    });

    const label = selectFileEntryLabel(collection, slug);

    const formatRawData = (raw: string) => {
      return this.entryWithFormat(collection)(
        createEntry(collection.get('name'), slug, path, {
          raw,
          label,
          mediaFiles,
          meta: { path: prepareMetaPath(path, collection) },
        }),
      );
    };

    const entry: EntryValue = formatRawData(raw);
    if (hasI18n(collection) && backup.i18n) {
      const i18n = formatI18nBackup(backup.i18n, formatRawData);
      entry.i18n = i18n;
    }

    return { entry };
  }

  async persistLocalDraftBackup(entry: EntryMap, collection: Collection) {
    try {
      await this.backupSync.acquire();
      const key = getEntryBackupKey(collection.get('name'), entry.get('slug'));
      const raw = this.entryToRaw(collection, entry);

      if (!raw.trim()) {
        return;
      }

      const mediaFiles = await Promise.all<MediaFile>(
        (entry.get('mediaFiles').toJS() as unknown as MediaFile[]).map(async file => {
          // make sure to serialize the file
          if (file.url?.startsWith('blob:')) {
            const blob = await fetch(file.url as string).then(res => res.blob());
            return { ...file, file: blobToFileObj(file.name, blob) };
          }
          return file;
        }),
      );

      let i18n;
      if (hasI18n(collection)) {
        i18n = getI18nBackup(collection, entry, entry => this.entryToRaw(collection, entry));
      }

      await localForage.setItem<BackupEntry>(key, {
        raw,
        path: entry.get('path'),
        mediaFiles,
        ...(i18n && { i18n }),
      });
      const result = await localForage.setItem(getEntryBackupKey(), raw);
      return result;
    } catch (e) {
      console.warn('persistLocalDraftBackup', e);
    } finally {
      this.backupSync.release();
    }
  }

  async deleteLocalDraftBackup(collection: Collection, slug: string) {
    try {
      await this.backupSync.acquire();
      await localForage.removeItem(getEntryBackupKey(collection.get('name'), slug));
      // delete new entry backup if not deleted
      slug && (await localForage.removeItem(getEntryBackupKey(collection.get('name'))));
      const result = await this.deleteAnonymousBackup();
      return result;
    } catch (e) {
      console.warn('deleteLocalDraftBackup', e);
    } finally {
      this.backupSync.release();
    }
  }

  // Unnamed backup for use in the global error boundary, should always be
  // deleted on cms load.
  deleteAnonymousBackup() {
    return localForage.removeItem(getEntryBackupKey());
  }

  async getEntry(state: State, collection: Collection, slug: string, withMediaFiles = true) {
    const path = selectEntryPath(collection, slug) as string;
    const label = selectFileEntryLabel(collection, slug);
    const extension = selectFolderEntryExtension(collection);

    const getEntryValue = async (path: string) => {
      const loadedEntry = await this.implementation.getEntry(path);
      let entry = createEntry(collection.get('name'), slug, loadedEntry.file.path, {
        raw: loadedEntry.data,
        label,
        mediaFiles: [],
        meta: { path: prepareMetaPath(loadedEntry.file.path, collection) },
      });

      entry = this.entryWithFormat(collection)(entry);
      if (withMediaFiles) {
        entry = await this.processEntry(state, collection, entry);
      }

      return entry;
    };

    let entryValue: EntryValue;
    if (hasI18n(collection)) {
      entryValue = await getI18nEntry(collection, extension, path, slug, getEntryValue);
    } else {
      entryValue = await getEntryValue(path);
    }

    return entryValue;
  }

  getMedia() {
    return this.implementation.getMedia();
  }

  getMediaFile(path: string) {
    return this.implementation.getMediaFile(path);
  }

  getMediaDisplayURL(displayURL: DisplayURL) {
    if (this.implementation.getMediaDisplayURL) {
      return this.implementation.getMediaDisplayURL(displayURL);
    }
    const err = new Error(
      'getMediaDisplayURL is not implemented by the current backend, but the backend returned a displayURL which was not a string!',
    ) as Error & { displayURL: DisplayURL };
    err.displayURL = displayURL;
    return Promise.reject(err);
  }

  entryWithFormat(collection: Collection) {
    return (entry: EntryValue): EntryValue => {
      const format = resolveFormat(collection, entry);
      if (entry && entry.raw !== undefined) {
        const data = (format && attempt(format.fromFile.bind(format, entry.raw))) || {};
        if (isError(data)) console.error(data);
        return Object.assign(entry, isError(data) ? { data: {}, unreadable: true } : { data });
      }
      return format.fromFile(entry);
    };
  }

  async processUnpublishedEntry(
    collection: Collection,
    entryData: UnpublishedEntry,
    withMediaFiles: boolean,
  ) {
    const { slug } = entryData;
    let extension: string;
    if (collection.get('type') === FILES) {
      const file = collection.get('files')!.find(f => f?.get('name') === slug);
      extension = extname(file!.get('file'));
    } else {
      extension = selectFolderEntryExtension(collection);
    }

    const mediaFiles: MediaFile[] = [];
    if (withMediaFiles) {
      const nonDataFiles = entryData.diffs.filter(d => !d.path.endsWith(extension));
      const files = await Promise.all(
        nonDataFiles.map(f =>
          this.implementation!.unpublishedEntryMediaFile(
            collection.get('name'),
            slug,
            f.path,
            f.id,
          ),
        ),
      );
      mediaFiles.push(...files.map(f => ({ ...f, draft: true })));
    }

    const dataFiles = sortBy(
      entryData.diffs.filter(d => d.path.endsWith(extension)),
      f => f.path.length,
    );

    const formatData = (data: string, path: string, newFile: boolean) => {
      const entry = createEntry(collection.get('name'), slug, path, {
        raw: data,
        isModification: !newFile,
        label: collection && selectFileEntryLabel(collection, slug),
        mediaFiles,
        updatedOn: entryData.updatedAt,
        author: entryData.pullRequestAuthor,
        status: entryData.status,
        meta: { path: prepareMetaPath(path, collection) },
      });

      const entryWithFormat = this.entryWithFormat(collection)(entry);
      return entryWithFormat;
    };

    const readAndFormatDataFile = async (dataFile: UnpublishedEntryDiff) => {
      const data = await this.implementation.unpublishedEntryDataFile(
        collection.get('name'),
        entryData.slug,
        dataFile.path,
        dataFile.id,
      );
      const entryWithFormat = formatData(data, dataFile.path, dataFile.newFile);
      return entryWithFormat;
    };

    // if the unpublished entry has no diffs, return the original
    if (dataFiles.length <= 0) {
      const loadedEntry = await this.implementation.getEntry(
        selectEntryPath(collection, slug) as string,
      );
      return formatData(loadedEntry.data, loadedEntry.file.path, false);
    } else if (hasI18n(collection)) {
      // we need to read all locales files and not just the changes
      const path = selectEntryPath(collection, slug) as string;
      const i18nFiles = getI18nDataFiles(collection, extension, path, slug, dataFiles);
      let entries = await Promise.all(
        i18nFiles.map(dataFile => readAndFormatDataFile(dataFile).catch(() => null)),
      );
      entries = entries.filter(Boolean);
      const grouped = await groupEntries(collection, extension, entries as EntryValue[]);
      return grouped[0];
    } else {
      const entryWithFormat = await readAndFormatDataFile(dataFiles[0]);
      return entryWithFormat;
    }
  }

  /**
   * The content keys of every entry under editorial workflow: the one call
   * that lists the workflow branches, without hydrating each draft.
   */
  async unpublishedContentKeys(): Promise<string[]> {
    return this.implementation.unpublishedEntries!();
  }

  async unpublishedEntries(collections: Collections) {
    const ids = await this.implementation.unpublishedEntries!();
    const entries = (
      await Promise.all(
        ids.map(async id => {
          let entryData;
          try {
            entryData = await this.implementation.unpublishedEntry({ id });
          } catch (error) {
            // A branch that matched the backend's listing but has no editorial
            // entry behind it (e.g. a hand-made branch or a closed MR) must not
            // take the whole board down with it.
            if (error.name === EDITORIAL_WORKFLOW_ERROR && error.notUnderEditorialWorkflow) {
              console.warn(`Skipping unpublished entry '${id}': ${error.message}`);
              return null;
            }
            throw error;
          }
          const collectionName = entryData.collection;
          const collection = collections.find(c => c.get('name') === collectionName);
          if (!collection) {
            console.warn(`Missing collection '${collectionName}' for unpublished entry '${id}'`);
            return null;
          }
          const entry = await this.processUnpublishedEntry(collection, entryData, false);
          return entry;
        }),
      )
    ).filter(Boolean) as EntryValue[];

    return { pagination: 0, entries };
  }

  async processEntry(state: State, collection: Collection, entry: EntryValue) {
    const integration = selectIntegration(state.integrations, null, 'assetStore');
    const mediaFolders = selectMediaFolders(
      state.config,
      collection,
      fromJS(entry) as unknown as EntryMap,
    );
    if (mediaFolders.length > 0 && !integration) {
      const files = await Promise.all(
        mediaFolders.map(folder => this.implementation.getMedia(folder)),
      );
      entry.mediaFiles = entry.mediaFiles.concat(...files);
    } else {
      entry.mediaFiles = entry.mediaFiles.concat(state.mediaLibrary.get('files') || []);
    }

    return entry;
  }

  async unpublishedEntry(state: State, collection: Collection, slug: string) {
    const entryData = await this.implementation!.unpublishedEntry!({
      collection: collection.get('name') as string,
      slug,
    });

    let entry = await this.processUnpublishedEntry(collection, entryData, true);
    entry = await this.processEntry(state, collection, entry);
    return entry;
  }

  /**
   * Creates a URL using `site_url` from the config and `preview_path` from the
   * entry's collection. Does not currently make a request through the backend,
   * but likely will in the future.
   */
  getDeploy(collection: Collection, slug: string, entry: EntryMap) {
    /**
     * If `site_url` is undefined or `show_preview_links` in the config is set to false, do nothing.
     */

    const baseUrl = this.config.site_url;

    if (!baseUrl || this.config.show_preview_links === false) {
      return;
    }

    return {
      url: previewUrlFormatter(baseUrl, collection, slug, entry, this.config.slug),
      status: 'SUCCESS',
    };
  }

  /**
   * Requests a base URL from the backend for previewing a specific entry.
   * Supports polling via `maxAttempts` and `interval` options, as there is
   * often a delay before a preview URL is available.
   */
  async getDeployPreview(
    collection: Collection,
    slug: string,
    entry: EntryMap,
    {
      maxAttempts = 1,
      interval = 5000,
      signal,
    }: { maxAttempts?: number; interval?: number; signal?: AbortSignal } = {},
  ) {
    /**
     * If the registered backend does not provide a `getDeployPreview` method, or
     * `show_preview_links` in the config is set to false, do nothing.
     */
    if (!this.implementation.getDeployPreview || this.config.show_preview_links === false) {
      return;
    }

    /**
     * Poll until the deploy succeeds (defaults to 1 attempt, so no polling by default).
     * A host reports a deploy as soon as its build starts, so a pending one is kept
     * and polled past; when attempts run out, the last status found is returned.
     * The wait doubles from `interval` up to 8 × `interval` (5, 10, 20, 40, 40 s…).
     */
    let deployPreview;
    for (let count = 0; count < maxAttempts; count++) {
      if (count > 0) {
        const wait = interval * Math.min(2 ** (count - 1), 8);
        await new Promise(resolve => setTimeout(resolve, wait));
      }
      if (signal?.aborted) {
        return;
      }
      deployPreview =
        (await this.implementation.getDeployPreview(collection.get('name'), slug)) || deployPreview;
      if (deployPreview?.status?.toUpperCase() === 'SUCCESS') {
        break;
      }
      // Nothing reported after four attempts (~35 s): most likely no preview builds.
      if (!deployPreview && count >= 3) {
        break;
      }
    }

    /**
     * If there's no deploy preview, do nothing.
     */
    if (!deployPreview) {
      return;
    }

    return {
      /**
       * Create a URL using the collection `preview_path`, if provided.
       */
      url: previewUrlFormatter(deployPreview.url, collection, slug, entry, this.config.slug),
      /**
       * Always capitalize the status for consistency.
       */
      status: deployPreview.status ? deployPreview.status.toUpperCase() : '',
    };
  }

  async persistEntry({
    config,
    collection,
    entryDraft: draft,
    assetProxies,
    usedSlugs = List<string>(),
    unpublished = false,
    status,
  }: PersistArgs) {
    const entryDraft = draft.set('entry', (await this.preSaveEntry(draft.get('entry'))) as Entry);

    const newEntry = entryDraft.getIn(['entry', 'newRecord']) || false;

    const useWorkflow = selectUseWorkflow(config);

    const customPath = selectCustomPath(collection, entryDraft);

    let dataFile: DataFile;
    if (newEntry) {
      if (!selectAllowNewEntries(collection)) {
        throw new Error('Not allowed to create new entries in this collection');
      }
      const limit = collection.get('limit') as number | undefined;
      if (
        collection.get('type') === FOLDER &&
        limit !== undefined &&
        limit !== null &&
        (await this.entrySlugsForCollectionLimit(collection, config, usedSlugs)).size >= limit
      ) {
        throw new Error(`Entry limit of ${limit} reached for collection ${collection.get('name')}`);
      }
      const slug = await this.generateUniqueSlug(
        collection,
        entryDraft.getIn(['entry', 'data']),
        config,
        usedSlugs,
        customPath,
      );
      const path =
        customPath && slug === slugFromCustomPath(collection, customPath)
          ? customPath
          : (selectEntryPath(collection, slug) as string);
      dataFile = {
        path,
        slug,
        raw: this.entryToRaw(collection, entryDraft.get('entry')),
      };

      updateAssetProxies(assetProxies, config, collection, entryDraft, path);
    } else {
      const slug = entryDraft.getIn(['entry', 'slug']);
      const path = entryDraft.getIn(['entry', 'path']);
      const newPath = customPath === path ? undefined : customPath;
      if (newPath && selectRejectsSlugCollisions(collection)) {
        await this.assertNoSlugCollision(
          collection,
          config,
          usedSlugs,
          slugFromCustomPath(collection, newPath),
        );
      }
      dataFile = {
        path,
        // for workflow entries we refresh the slug on publish
        slug: customPath && !useWorkflow ? slugFromCustomPath(collection, customPath) : slug,
        raw: this.entryToRaw(collection, entryDraft.get('entry')),
        newPath,
      };
    }

    const { slug, path, newPath } = dataFile;

    let dataFiles = [dataFile];
    if (hasI18n(collection)) {
      const extension = selectFolderEntryExtension(collection);
      dataFiles = getI18nFiles(
        collection,
        extension,
        entryDraft.get('entry'),
        (draftData: EntryMap) => this.entryToRaw(collection, draftData),
        path,
        slug,
        newPath,
      );
    }

    const user = (await this.currentUser()) as User;
    const commitMessage = commitMessageFormatter(
      newEntry ? 'create' : 'update',
      config,
      {
        collection,
        slug,
        path,
        authorLogin: user.login,
        authorName: user.name,
        authorEmail: user.email,
      },
      user.useOpenAuthoring,
    );

    const collectionName = collection.get('name');
    const hasSubfolders = movesEntryFolder(collection, path);

    const updatedOptions = { unpublished, status };
    const opts = {
      newEntry,
      commitMessage,
      collectionName,
      useWorkflow,
      hasSubfolders,
      // The entry's title, for backends that record deploys. Guarded: a preSave
      // handler may have reshaped the data, and a throw here would cost the save.
      entryLabel: safeEntryLabel(collection, entryDraft.get('entry')),
      entryPath: path,
      ...updatedOptions,
    };

    if (!useWorkflow) {
      await this.invokePrePublishEvent(entryDraft.get('entry'));
    }

    await this.implementation.persistEntry(
      {
        dataFiles,
        assets: assetProxies,
      },
      opts,
    );

    await this.invokePostSaveEvent(entryDraft.get('entry'));

    if (!useWorkflow) {
      await this.invokePostPublishEvent(entryDraft.get('entry'));
    }

    return slug;
  }

  /**
   * Saves the entries in the given order, in one commit. The collection is read
   * again, so that a change by someone else since the page was opened is kept.
   * An entry that is not in `slugs` keeps its place.
   */
  async reorderEntries(state: State, collection: Collection, slugs: string[]) {
    const { config } = state;
    const orderField = collection.get('order_field') as string;
    const saved = sortBy(await this.listAllEntries(collection), ({ data }) => data[orderField]);
    const inOrder = sortBy(
      saved.filter(({ slug }) => slugs.includes(slug)),
      ({ slug }) => slugs.indexOf(slug),
    );
    const entries = saved.map(entry =>
      slugs.includes(entry.slug) ? (inOrder.shift() as EntryValue) : entry,
    );
    const numbers = getOrderNumbers(entries.map(({ data }) => data[orderField]));
    const moved = entries
      .map(({ slug, data }, index) => ({ slug, current: data[orderField], number: numbers[index] }))
      .filter(({ current, number }) => current !== number);
    if (moved.length === 0) {
      return;
    }

    const drafts: EntryMap[] = [];
    for (const batch of chunk(moved, 10)) {
      const loaded = batch.map(({ slug, number }) =>
        this.setEntryOrder(state, collection, slug, number),
      );
      drafts.push(...(await Promise.all(loaded)));
    }

    const reordered: EntryMap[] = [];
    for (const draft of drafts) {
      reordered.push(await this.preSaveEntry(draft));
    }

    const user = (await this.currentUser()) as User;
    const commitMessage = commitMessageFormatter('reorder', config, {
      collection,
      authorLogin: user.login,
      authorName: user.name,
      authorEmail: user.email,
    });

    for (const entry of reordered) {
      await this.invokePrePublishEvent(entry);
    }

    await this.implementation.persistEntry(
      { dataFiles: reordered.flatMap(entry => this.entryToFiles(collection, entry)), assets: [] },
      {
        newEntry: false,
        commitMessage,
        collectionName: collection.get('name'),
        useWorkflow: false,
        hasSubfolders: false,
      },
    );

    for (const entry of reordered) {
      await this.invokePostSaveEvent(entry);
      await this.invokePostPublishEvent(entry);
    }
  }

  async setEntryOrder(state: State, collection: Collection, slug: string, number: number) {
    const orderField = collection.get('order_field') as string;
    const { defaultLocale } = getI18nInfo(collection) as I18nInfo;
    // A listing can come from a cache, and it does not have the other locale files.
    const entry = await this.getEntry(state, collection, slug, false);
    const { i18nLocales } = entry;
    const i18n = i18nLocales ? pick(entry.i18n, i18nLocales) : entry.i18n;

    // Saving an entry without what is in its file would empty the file.
    const hasDefaultLocale = !i18nLocales || i18nLocales.includes(defaultLocale);
    if (entry.unreadable || isEmpty(entry.data) || !hasDefaultLocale) {
      throw new Error(`Could not read ${selectEntryPath(collection, slug)}`);
    }

    const draft = fromJS({ entry: { ...entry, ...(i18n && { i18n }) } }) as unknown as EntryDraft;
    return duplicateI18nFields(
      draft.setIn(['entry', 'data', orderField], number),
      selectField(collection, orderField) as EntryField,
      Object.keys(i18n ?? {}),
      defaultLocale,
    ).get('entry');
  }

  entryToFiles(collection: Collection, entry: EntryMap): DataFile[] {
    const path = entry.get('path');
    const slug = entry.get('slug');
    if (!hasI18n(collection)) {
      return [{ path, slug, raw: this.entryToRaw(collection, entry) }];
    }
    return getI18nFiles(
      collection,
      selectFolderEntryExtension(collection),
      entry,
      (draftData: EntryMap) => this.entryToRaw(collection, draftData),
      path,
      slug,
    );
  }

  /** A preSave handler returns the entry or only its data. */
  async preSaveEntry(entry: EntryMap): Promise<EntryMap> {
    const updated = await this.invokePreSaveEvent(entry);
    return updated.get('data') === undefined ? entry.set('data', updated) : updated;
  }

  async invokeEventWithEntry(event: string, entry: EntryMap) {
    const { login, name } = (await this.currentUser()) as User;
    return await invokeEvent({ name: event, data: { entry, author: { login, name } } });
  }

  async invokePrePublishEvent(entry: EntryMap) {
    await this.invokeEventWithEntry('prePublish', entry);
  }

  async invokePostPublishEvent(entry: EntryMap) {
    await this.invokeEventWithEntry('postPublish', entry);
  }

  async invokePreUnpublishEvent(entry: EntryMap) {
    await this.invokeEventWithEntry('preUnpublish', entry);
  }

  async invokePostUnpublishEvent(entry: EntryMap) {
    await this.invokeEventWithEntry('postUnpublish', entry);
  }

  async invokePreSaveEvent(entry: EntryMap) {
    return await this.invokeEventWithEntry('preSave', entry);
  }

  async invokePostSaveEvent(entry: EntryMap) {
    await this.invokeEventWithEntry('postSave', entry);
  }

  async persistMedia(config: CmsConfig, file: AssetProxy) {
    const user = (await this.currentUser()) as User;
    const options = {
      commitMessage: commitMessageFormatter(
        'uploadMedia',
        config,
        {
          path: file.path,
          authorLogin: user.login,
          authorName: user.name,
          authorEmail: user.email,
        },
        user.useOpenAuthoring,
      ),
    };
    return this.implementation.persistMedia(file, options);
  }

  /**
   * Whether a locale file exists, for deleteEntry. GitHub resolves a missing
   * file as empty content, so the content is checked; a non-404 failure counts
   * as "exists", since skipping a real file would orphan a translation.
   */
  private async i18nFileExists(path: string) {
    try {
      const { data } = await this.implementation.getEntry(path);
      return !!data;
    } catch (error) {
      return (error as { status?: number })?.status !== 404;
    }
  }

  async deleteEntry(state: State, collection: Collection, slug: string) {
    const config = state.config;
    const path = selectEntryPath(collection, slug) as string;
    const extension = selectFolderEntryExtension(collection) as string;

    if (!selectAllowDeletion(collection)) {
      throw new Error('Not allowed to delete entries in this collection');
    }

    const user = (await this.currentUser()) as User;
    const commitMessage = commitMessageFormatter(
      'delete',
      config,
      {
        collection,
        slug,
        path,
        authorLogin: user.login,
        authorName: user.name,
        authorEmail: user.email,
      },
      user.useOpenAuthoring,
    );

    const entry = selectEntry(state.entries, collection.get('name'), slug);
    await this.invokePreUnpublishEvent(entry);
    let paths = [path];
    if (hasI18n(collection)) {
      // Only the locales that exist: deleting a missing path fails the commit.
      const files = getI18nFilesToDelete(collection, extension, path, slug, entry);
      const exists = await Promise.all(
        files.map(file => file.known || this.i18nFileExists(file.path)),
      );
      paths = files.filter((_, i) => exists[i]).map(file => file.path);
    }
    await this.implementation.deleteFiles(paths, commitMessage);

    await this.invokePostUnpublishEvent(entry);
  }

  async deleteMedia(config: CmsConfig, path: string) {
    const user = (await this.currentUser()) as User;
    const commitMessage = commitMessageFormatter(
      'deleteMedia',
      config,
      {
        path,
        authorLogin: user.login,
        authorName: user.name,
        authorEmail: user.email,
      },
      user.useOpenAuthoring,
    );
    return this.implementation.deleteFiles([path], commitMessage);
  }

  persistUnpublishedEntry(args: PersistArgs) {
    return this.persistEntry({ ...args, unpublished: true });
  }

  updateUnpublishedEntryStatus(collection: string, slug: string, newStatus: string) {
    return this.implementation.updateUnpublishedEntryStatus!(collection, slug, newStatus);
  }

  async publishUnpublishedEntry(entry: EntryMap) {
    const collection = entry.get('collection');
    const slug = entry.get('slug');

    await this.invokePrePublishEvent(entry);
    await this.implementation.publishUnpublishedEntry!(collection, slug);
    await this.invokePostPublishEvent(entry);
  }

  deleteUnpublishedEntry(collection: string, slug: string) {
    return this.implementation.deleteUnpublishedEntry!(collection, slug);
  }

  entryToRaw(collection: Collection, entry: EntryMap): string {
    const format = resolveFormat(collection, entry.toJS());
    const fieldsOrder = this.fieldsOrder(collection, entry);
    const fieldsComments = selectFieldsComments(collection, entry);
    let content = format.toFile(entry.get('data').toJS(), fieldsOrder, fieldsComments);
    if (content.slice(-1) != '\n') {
      // add the EOL if it does not exist.
      content += '\n';
    }
    return content;
  }

  fieldsOrder(collection: Collection, entry: EntryMap) {
    const fields = collection.get('fields');
    if (fields) {
      return collection
        .get('fields')
        .map(f => f!.get('name'))
        .toArray();
    }

    const files = collection.get('files');
    const file = (files || List<CollectionFile>())
      .filter(f => f!.get('name') === entry.get('slug'))
      .get(0);

    if (file == null) {
      throw new Error(`No file found for ${entry.get('slug')} in ${collection.get('name')}`);
    }
    return file
      .get('fields')
      .map(f => f!.get('name'))
      .toArray();
  }

  filterEntries(collection: { entries: EntryValue[] }, filterRule: FilterRule) {
    return collection.entries.filter(entry => {
      const fieldValue = entry.data[filterRule.get('field')];
      if (Array.isArray(fieldValue)) {
        return fieldValue.includes(filterRule.get('value'));
      }
      return fieldValue === filterRule.get('value');
    });
  }
}

export function resolveBackend(config: CmsConfig) {
  if (!config.backend.name) {
    throw new Error('No backend defined in configuration');
  }

  const { name } = config.backend;
  const authStore = new LocalStorageAuthStore();

  const backend = getBackend(name);
  if (!backend) {
    throw new Error(`Backend not found: ${name}`);
  } else {
    return new Backend(backend, { backendName: name, authStore, config });
  }
}

export const currentBackend = (function () {
  let backend: Backend;

  return (config: CmsConfig) => {
    if (backend) {
      return backend;
    }

    return (backend = resolveBackend(config));
  };
})();
