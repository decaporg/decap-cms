import { Map, List, fromJS } from 'immutable';

import {
  resolveBackend,
  Backend,
  extractSearchFields,
  expandSearchEntries,
  mergeExpandedEntries,
} from '../backend';
import { getBackend } from '../lib/registry';
import { FOLDER, FILES } from '../constants/collectionTypes';
import { EDITORIAL_WORKFLOW } from '../constants/publishModes';

jest.mock('../lib/registry');
jest.mock('decap-cms-lib-util');
jest.mock('../lib/urlHelper');

function notFound() {
  return Promise.reject(Object.assign(new Error('Not Found'), { status: 404 }));
}

describe('Backend', () => {
  describe('filterEntries', () => {
    let backend;

    beforeEach(() => {
      getBackend.mockReturnValue({
        init: jest.fn(),
      });
      backend = resolveBackend({
        backend: {
          name: 'git-gateway',
        },
      });
    });

    it('filters string values', () => {
      const result = backend.filterEntries(
        {
          entries: [
            {
              data: {
                testField: 'testValue',
              },
            },
            {
              data: {
                testField: 'testValue2',
              },
            },
          ],
        },
        Map({ field: 'testField', value: 'testValue' }),
      );

      expect(result.length).toBe(1);
    });

    it('filters number values', () => {
      const result = backend.filterEntries(
        {
          entries: [
            {
              data: {
                testField: 42,
              },
            },
            {
              data: {
                testField: 5,
              },
            },
          ],
        },
        Map({ field: 'testField', value: 42 }),
      );

      expect(result.length).toBe(1);
    });

    it('filters boolean values', () => {
      const result = backend.filterEntries(
        {
          entries: [
            {
              data: {
                testField: false,
              },
            },
            {
              data: {
                testField: true,
              },
            },
          ],
        },
        Map({ field: 'testField', value: false }),
      );

      expect(result.length).toBe(1);
    });

    it('filters list values', () => {
      const result = backend.filterEntries(
        {
          entries: [
            {
              data: {
                testField: ['valueOne', 'valueTwo', 'testValue'],
              },
            },
            {
              data: {
                testField: ['valueThree'],
              },
            },
          ],
        },
        Map({ field: 'testField', value: 'testValue' }),
      );

      expect(result.length).toBe(1);
    });
  });

  describe('processEntries', () => {
    let backend;

    function createBackend() {
      getBackend.mockReturnValue({
        init: jest.fn(),
      });
      return resolveBackend({
        backend: {
          name: 'git-gateway',
        },
      });
    }

    function createCollection(i18n) {
      return fromJS({
        name: 'posts',
        type: FOLDER,
        folder: '_posts',
        format: 'yaml',
        extension: 'yml',
        filter: { field: 'draft', value: false },
        fields: [{ name: 'title' }, { name: 'draft' }],
        ...(i18n && { i18n }),
      });
    }

    function loadedEntry(path, data) {
      return { file: { path }, data };
    }

    beforeEach(() => {
      backend = createBackend();
    });

    it('filters entries of a single file i18n collection on the default locale data', () => {
      const collection = createCollection({
        structure: 'single_file',
        locales: ['en', 'de'],
        default_locale: 'en',
      });

      const result = backend.processEntries(
        [
          loadedEntry(
            '_posts/published.yml',
            'en:\n  title: Published\n  draft: false\nde:\n  title: Veröffentlicht\n  draft: false\n',
          ),
          loadedEntry(
            '_posts/drafted.yml',
            'en:\n  title: Drafted\n  draft: true\nde:\n  title: Entwurf\n  draft: true\n',
          ),
        ],
        collection,
      );

      expect(result).toHaveLength(1);
      expect(result[0].slug).toBe('published');
      expect(result[0].data).toEqual({ title: 'Published', draft: false });
      expect(result[0].i18n).toEqual({
        de: { data: { title: 'Veröffentlicht', draft: false } },
      });
    });

    it('keeps translations of a multiple files i18n collection whose filter field is not translated', () => {
      const collection = createCollection({
        structure: 'multiple_files',
        locales: ['en', 'de'],
        default_locale: 'en',
      });

      const result = backend.processEntries(
        [
          loadedEntry('_posts/published.en.yml', 'title: Published\ndraft: false\n'),
          loadedEntry('_posts/published.de.yml', 'title: Veröffentlicht\n'),
          loadedEntry('_posts/drafted.en.yml', 'title: Drafted\ndraft: true\n'),
          loadedEntry('_posts/drafted.de.yml', 'title: Entwurf\n'),
        ],
        collection,
      );

      expect(result).toHaveLength(1);
      expect(result[0].slug).toBe('published');
      expect(result[0].data).toEqual({ title: 'Published', draft: false });
      expect(result[0].i18n).toEqual({ de: { data: { title: 'Veröffentlicht' } } });
    });

    it('filters entries of a collection without i18n', () => {
      const result = backend.processEntries(
        [
          loadedEntry('_posts/published.yml', 'title: Published\ndraft: false\n'),
          loadedEntry('_posts/drafted.yml', 'title: Drafted\ndraft: true\n'),
        ],
        createCollection(),
      );

      expect(result).toHaveLength(1);
      expect(result[0].slug).toBe('published');
      expect(result[0].data).toEqual({ title: 'Published', draft: false });
    });
  });

  describe('getLocalDraftBackup', () => {
    const { localForage, asyncLock } = require('decap-cms-lib-util');

    asyncLock.mockImplementation(() => ({ acquire: jest.fn(), release: jest.fn() }));

    beforeEach(() => {
      jest.clearAllMocks();
    });

    it('should return empty object on no item', async () => {
      const implementation = {
        init: jest.fn(() => implementation),
      };

      const backend = new Backend(implementation, { config: {}, backendName: 'github' });

      const collection = Map({
        name: 'posts',
      });
      const slug = 'slug';

      localForage.getItem.mockReturnValue();

      const result = await backend.getLocalDraftBackup(collection, slug);

      expect(result).toEqual({});
      expect(localForage.getItem).toHaveBeenCalledTimes(1);
      expect(localForage.getItem).toHaveBeenCalledWith('backup.posts.slug');
    });

    it('should return empty object on item with empty content', async () => {
      const implementation = {
        init: jest.fn(() => implementation),
      };
      const backend = new Backend(implementation, { config: {}, backendName: 'github' });

      const collection = Map({
        name: 'posts',
      });
      const slug = 'slug';

      localForage.getItem.mockReturnValue({ raw: '' });

      const result = await backend.getLocalDraftBackup(collection, slug);

      expect(result).toEqual({});
      expect(localForage.getItem).toHaveBeenCalledTimes(1);
      expect(localForage.getItem).toHaveBeenCalledWith('backup.posts.slug');
    });

    it('should return backup entry, empty media files and assets when only raw property was saved', async () => {
      const implementation = {
        init: jest.fn(() => implementation),
      };

      const backend = new Backend(implementation, { config: {}, backendName: 'github' });

      const collection = Map({
        name: 'posts',
      });
      const slug = 'slug';

      localForage.getItem.mockReturnValue({
        raw: '---\ntitle: "Hello World"\n---\n',
      });

      const result = await backend.getLocalDraftBackup(collection, slug);

      expect(result).toEqual({
        entry: {
          author: '',
          mediaFiles: [],
          collection: 'posts',
          slug: 'slug',
          path: '',
          partial: false,
          raw: '---\ntitle: "Hello World"\n---\n',
          data: { title: 'Hello World' },
          meta: {},
          i18n: {},
          label: null,
          isModification: null,
          status: '',
          updatedOn: '',
        },
      });
      expect(localForage.getItem).toHaveBeenCalledTimes(1);
      expect(localForage.getItem).toHaveBeenCalledWith('backup.posts.slug');
    });

    it('should return backup entry, media files and assets when all were backed up', async () => {
      const implementation = {
        init: jest.fn(() => implementation),
      };

      const backend = new Backend(implementation, { config: {}, backendName: 'github' });

      const collection = Map({
        name: 'posts',
      });
      const slug = 'slug';

      localForage.getItem.mockReturnValue({
        raw: '---\ntitle: "Hello World"\n---\n',
        mediaFiles: [{ id: '1' }],
      });

      const result = await backend.getLocalDraftBackup(collection, slug);

      expect(result).toEqual({
        entry: {
          author: '',
          mediaFiles: [{ id: '1' }],
          collection: 'posts',
          slug: 'slug',
          path: '',
          partial: false,
          raw: '---\ntitle: "Hello World"\n---\n',
          data: { title: 'Hello World' },
          meta: {},
          i18n: {},
          label: null,
          isModification: null,
          status: '',
          updatedOn: '',
        },
      });
      expect(localForage.getItem).toHaveBeenCalledTimes(1);
      expect(localForage.getItem).toHaveBeenCalledWith('backup.posts.slug');
    });
  });

  describe('persistLocalDraftBackup', () => {
    const { localForage } = require('decap-cms-lib-util');

    beforeEach(() => {
      jest.clearAllMocks();
    });

    it('should not persist empty entry', async () => {
      const implementation = {
        init: jest.fn(() => implementation),
      };

      const backend = new Backend(implementation, { config: {}, backendName: 'github' });

      backend.entryToRaw = jest.fn().mockReturnValue('');

      const collection = Map({
        name: 'posts',
      });

      const slug = 'slug';

      const entry = Map({
        slug,
      });

      await backend.persistLocalDraftBackup(entry, collection);

      expect(backend.entryToRaw).toHaveBeenCalledTimes(1);
      expect(backend.entryToRaw).toHaveBeenCalledWith(collection, entry);
      expect(localForage.setItem).toHaveBeenCalledTimes(0);
    });

    it('should persist non empty entry', async () => {
      const implementation = {
        init: jest.fn(() => implementation),
      };

      const backend = new Backend(implementation, { config: {}, backendName: 'github' });

      backend.entryToRaw = jest.fn().mockReturnValue('content');

      const collection = Map({
        name: 'posts',
      });

      const slug = 'slug';

      const entry = Map({
        slug,
        path: 'content/posts/entry.md',
        mediaFiles: List([{ id: '1' }]),
      });

      await backend.persistLocalDraftBackup(entry, collection);

      expect(backend.entryToRaw).toHaveBeenCalledTimes(1);
      expect(backend.entryToRaw).toHaveBeenCalledWith(collection, entry);
      expect(localForage.setItem).toHaveBeenCalledTimes(2);
      expect(localForage.setItem).toHaveBeenCalledWith('backup.posts.slug', {
        mediaFiles: [{ id: '1' }],
        path: 'content/posts/entry.md',
        raw: 'content',
      });
      expect(localForage.setItem).toHaveBeenCalledWith('backup', 'content');
    });
  });

  describe('getDeployPreview', () => {
    const pending = { url: 'https://preview.example', status: 'other' };
    const ready = { url: 'https://preview.example', status: 'success' };

    function poll(answers, maxAttempts, interval = 0) {
      const getDeployPreview = jest.fn();
      answers.forEach(answer => getDeployPreview.mockResolvedValueOnce(answer));
      const implementation = { getDeployPreview, init: () => implementation };
      const backend = new Backend(implementation, { config: { slug: {} }, backendName: 'github' });
      const collection = fromJS({ name: 'posts' });
      const entry = fromJS({ slug: 'my-post', data: {} });
      const result = backend.getDeployPreview(collection, 'my-post', entry, {
        maxAttempts,
        interval,
      });
      return { result, getDeployPreview };
    }

    it('polls past a pending deploy until it succeeds', async () => {
      const { result, getDeployPreview } = poll([null, pending, ready, ready], 10);
      await expect(result).resolves.toEqual({ url: ready.url, status: 'SUCCESS' });
      expect(getDeployPreview).toHaveBeenCalledTimes(3);
    });

    it('keeps the last status found and polls on until attempts run out', async () => {
      const { result, getDeployPreview } = poll([pending], 6);
      await expect(result).resolves.toEqual({ url: pending.url, status: 'OTHER' });
      expect(getDeployPreview).toHaveBeenCalledTimes(6);
    });

    it('gives up after four attempts that find nothing', async () => {
      const { result, getDeployPreview } = poll([], 10);
      await expect(result).resolves.toBeUndefined();
      expect(getDeployPreview).toHaveBeenCalledTimes(4);
    });

    it('doubles the wait between attempts, up to eight intervals', async () => {
      const timer = jest.spyOn(global, 'setTimeout').mockImplementation(callback => callback());
      await poll([pending], 6, 5000).result;
      const waits = timer.mock.calls.map(([, wait]) => wait);
      timer.mockRestore();
      expect(waits).toEqual([5000, 10000, 20000, 40000, 40000]);
    });
  });

  describe('persistEntry', () => {
    it('should update the draft with the new entry returned by preSave event', async () => {
      const implementation = {
        init: jest.fn(() => implementation),
        persistEntry: jest.fn(() => implementation),
      };

      const config = {
        backend: {
          commit_messages: 'commit-messages',
        },
      };
      const collection = Map({
        name: 'posts',
      });
      const entry = Map({
        data: 'old_data',
      });
      const newEntry = Map({
        data: 'new_data',
      });
      const entryDraft = Map({
        entry,
      });
      const user = { login: 'login', name: 'name' };
      const backend = new Backend(implementation, { config, backendName: 'github' });

      backend.currentUser = jest.fn().mockResolvedValue(user);
      backend.entryToRaw = jest.fn().mockReturnValue('content');
      backend.invokePreSaveEvent = jest.fn().mockReturnValueOnce(newEntry);

      await backend.persistEntry({ config, collection, entryDraft });

      expect(backend.entryToRaw).toHaveBeenCalledTimes(1);
      expect(backend.entryToRaw).toHaveBeenCalledWith(collection, newEntry);
    });

    it('should update the draft with the new data returned by preSave event', async () => {
      const implementation = {
        init: jest.fn(() => implementation),
        persistEntry: jest.fn(() => implementation),
      };

      const config = {
        backend: {
          commit_messages: 'commit-messages',
        },
      };
      const collection = Map({
        name: 'posts',
      });
      const entry = Map({
        data: Map({}),
      });
      const newData = Map({});
      const newEntry = Map({
        data: newData,
      });
      const entryDraft = Map({
        entry,
      });
      const user = { login: 'login', name: 'name' };
      const backend = new Backend(implementation, { config, backendName: 'github' });

      backend.currentUser = jest.fn().mockResolvedValue(user);
      backend.entryToRaw = jest.fn().mockReturnValue('content');
      backend.invokePreSaveEvent = jest.fn().mockReturnValueOnce(newData);

      await backend.persistEntry({ config, collection, entryDraft });

      expect(backend.entryToRaw).toHaveBeenCalledTimes(1);
      expect(backend.entryToRaw).toHaveBeenCalledWith(collection, newEntry);
    });

    it('should reject new entries when collection limit is reached', async () => {
      const implementation = {
        init: jest.fn(() => implementation),
        persistEntry: jest.fn(() => implementation),
      };

      const config = {
        backend: {
          commit_messages: 'commit-messages',
        },
      };
      const collection = Map({
        name: 'posts',
        type: FOLDER,
        create: true,
        limit: 1,
      });
      const entry = Map({
        data: Map({}),
        newRecord: true,
      });
      const entryDraft = Map({
        entry,
      });

      const user = { login: 'login', name: 'name' };
      const backend = new Backend(implementation, { config, backendName: 'github' });

      backend.currentUser = jest.fn().mockResolvedValue(user);
      backend.invokePreSaveEvent = jest.fn().mockReturnValueOnce(entry);
      backend.listAllEntries = jest.fn().mockResolvedValue([{ slug: 'existing' }]);

      await expect(
        backend.persistEntry({
          config,
          collection,
          entryDraft,
          assetProxies: [],
          usedSlugs: List(),
        }),
      ).rejects.toThrow('Entry limit of 1 reached for collection posts');

      expect(backend.listAllEntries).toHaveBeenCalledWith(collection);
      expect(implementation.persistEntry).toHaveBeenCalledTimes(0);
    });

    it('should include unpublished workflow entries when checking collection limits', async () => {
      const implementation = {
        init: jest.fn(() => implementation),
        persistEntry: jest.fn(() => implementation),
        unpublishedEntries: jest.fn().mockResolvedValue(['posts/draft']),
        unpublishedEntry: jest.fn().mockResolvedValue({
          collection: 'posts',
          slug: 'draft',
          status: 'draft',
          diffs: [],
          updatedAt: '',
        }),
      };

      const config = {
        backend: {
          commit_messages: 'commit-messages',
        },
        publish_mode: EDITORIAL_WORKFLOW,
      };
      const collection = Map({
        name: 'posts',
        type: FOLDER,
        create: true,
        limit: 1,
      });
      const entry = Map({
        data: Map({}),
        newRecord: true,
      });
      const entryDraft = Map({
        entry,
      });

      const backend = new Backend(implementation, { config, backendName: 'github' });

      backend.invokePreSaveEvent = jest.fn().mockReturnValueOnce(entry);
      backend.listAllEntries = jest.fn().mockResolvedValue([]);

      await expect(
        backend.persistEntry({
          config,
          collection,
          entryDraft,
          assetProxies: [],
          usedSlugs: List(),
        }),
      ).rejects.toThrow('Entry limit of 1 reached for collection posts');

      expect(implementation.unpublishedEntries).toHaveBeenCalledTimes(1);
      expect(implementation.persistEntry).toHaveBeenCalledTimes(0);
    });

    it('should use complete published entries instead of loaded slugs when checking limits', async () => {
      const implementation = {
        init: jest.fn(() => implementation),
        persistEntry: jest.fn(() => implementation),
      };

      const config = {
        backend: {
          commit_messages: 'commit-messages',
        },
      };
      const collection = Map({
        name: 'posts',
        type: FOLDER,
        create: true,
        limit: 2,
      });
      const entry = Map({
        data: Map({}),
        newRecord: true,
      });
      const entryDraft = Map({
        entry,
      });

      const backend = new Backend(implementation, { config, backendName: 'github' });

      backend.invokePreSaveEvent = jest.fn().mockReturnValueOnce(entry);
      backend.listAllEntries = jest.fn().mockResolvedValue([{ slug: 'one' }, { slug: 'two' }]);

      await expect(
        backend.persistEntry({
          config,
          collection,
          entryDraft,
          assetProxies: [],
          usedSlugs: List(['one']),
        }),
      ).rejects.toThrow('Entry limit of 2 reached for collection posts');

      expect(implementation.persistEntry).toHaveBeenCalledTimes(0);
    });

    it('should preserve slug when preSave event handler modifies file collection entry', async () => {
      const implementation = {
        init: jest.fn(() => implementation),
        persistEntry: jest.fn(() => implementation),
      };

      const config = {
        backend: {
          commit_messages: 'commit-messages',
        },
      };

      // File collection with a single file
      const collection = Map({
        name: 'settings',
        type: FILES,
        files: List([
          Map({
            name: 'config',
            file: 'data/config.json',
            fields: List([Map({ name: 'title', widget: 'string' })]),
          }),
        ]),
      });

      const originalEntry = Map({
        slug: 'config',
        path: 'data/config.json',
        data: Map({ title: 'original' }),
        meta: Map({ path: 'data/config.json' }),
      });

      const entryDraft = Map({
        entry: originalEntry,
      });

      const user = { login: 'login', name: 'name' };
      const backend = new Backend(implementation, { config, backendName: 'github' });

      backend.currentUser = jest.fn().mockResolvedValue(user);
      backend.entryToRaw = jest.fn().mockReturnValue('content');

      // Mock invokePreSaveEvent to simulate a preSave handler that modifies data
      // This is what happens when custom widgets or event handlers modify entry data
      // The key is that it returns the FULL entry with slug, not just the data
      backend.invokePreSaveEvent = jest.fn().mockImplementation(async entry => {
        // Simulate a preSave handler modifying the data field
        return entry.setIn(['data', 'title'], 'modified');
      });

      await backend.persistEntry({ config, collection, entryDraft });

      // Verify entryToRaw was called with an entry that has the slug
      expect(backend.entryToRaw).toHaveBeenCalledTimes(1);
      const entryPassedToRaw = backend.entryToRaw.mock.calls[0][1];

      // Critical assertion: slug must be preserved
      expect(entryPassedToRaw.get('slug')).toBe('config');
      expect(entryPassedToRaw.get('path')).toBe('data/config.json');
      expect(entryPassedToRaw.getIn(['data', 'title'])).toBe('modified');
    });
  });

  describe('reorderEntries', () => {
    const user = { login: 'login', name: 'name' };
    const config = { backend: { name: 'github' } };
    const state = { config, integrations: Map(), mediaLibrary: Map() };

    function setup(files, collectionConfig = {}) {
      const collection = fromJS({
        name: 'pages',
        label: 'Pages',
        type: FOLDER,
        folder: 'pages',
        extension: 'md',
        order_field: 'position',
        fields: [
          { name: 'title', widget: 'string' },
          { name: 'position', widget: 'number', i18n: 'duplicate' },
          { name: 'body', widget: 'markdown' },
        ],
        ...collectionConfig,
      });
      const implementation = {
        init: jest.fn(() => implementation),
        allEntriesByFolder: jest.fn((folder, extension, depth, regex) =>
          Promise.resolve(
            Object.entries(files)
              .filter(([path]) => !regex || regex.test(path))
              .map(([path, data]) => ({ file: { path }, data })),
          ),
        ),
        // GitHub answers a missing file with empty content, not a 404.
        getEntry: jest.fn(path => Promise.resolve({ file: { path }, data: files[path] || '' })),
        persistEntry: jest.fn().mockResolvedValue(),
      };
      const backend = new Backend(implementation, { config, backendName: 'github' });
      backend.currentUser = jest.fn().mockResolvedValue(user);
      backend.invokeEventWithEntry = jest.fn((name, entry) => Promise.resolve(entry));
      async function reorder(slugs) {
        await backend.reorderEntries(state, collection, slugs);
        return implementation.persistEntry.mock.calls.map(([{ dataFiles }]) =>
          Object.fromEntries(dataFiles.map(({ path, raw }) => [path, raw])),
        );
      }
      return { backend, implementation, reorder };
    }

    function page(position, title = 'Title') {
      const order = position === undefined ? '' : `position: ${position}\n`;
      return `---\ntitle: ${title}\n${order}---\nThe *body*\n`;
    }

    it('saves only the entries between the old and the new place, in one commit', async () => {
      const { backend, implementation, reorder } = setup({
        'pages/a.md': page(5),
        'pages/b.md': page(9),
        'pages/c.md': page(10),
        'pages/d.md': page(20),
      });

      expect(await reorder(['a', 'c', 'b', 'd'])).toEqual([
        { 'pages/c.md': page(9), 'pages/b.md': page(10) },
      ]);
      expect(implementation.persistEntry).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          commitMessage: 'Reorder Pages entries',
          collectionName: 'pages',
          useWorkflow: false,
        }),
      );
      expect(
        backend.invokeEventWithEntry.mock.calls.map(([name, entry]) => [name, entry.get('slug')]),
      ).toEqual([
        ['preSave', 'c'],
        ['preSave', 'b'],
        ['prePublish', 'c'],
        ['prePublish', 'b'],
        ['postSave', 'c'],
        ['postPublish', 'c'],
        ['postSave', 'b'],
        ['postPublish', 'b'],
      ]);
    });

    it('numbers an entry without a number after the last one', async () => {
      const { reorder } = setup({
        'pages/a.md': page(10),
        'pages/b.md': page(20),
        'pages/new.md': page(),
      });

      expect(await reorder(['a', 'b', 'new'])).toEqual([{ 'pages/new.md': page(21) }]);
    });

    it('numbers all entries when a number is used twice', async () => {
      const { reorder } = setup({
        'pages/a.md': page(1),
        'pages/b.md': page(1),
        'pages/c.md': page(3),
      });

      expect(await reorder(['b', 'a', 'c'])).toEqual([{ 'pages/a.md': page(2) }]);
    });

    it('numbers all entries when no entry has a number', async () => {
      const { reorder } = setup({ 'pages/a.md': page(), 'pages/b.md': page() });

      expect(await reorder(['b', 'a'])).toEqual([{ 'pages/b.md': page(1), 'pages/a.md': page(2) }]);
    });

    it('saves what a preSave handler returns', async () => {
      const { backend, reorder } = setup({ 'pages/a.md': page(1), 'pages/b.md': page() });
      backend.invokeEventWithEntry.mockImplementation(async (name, entry) =>
        name === 'preSave' ? entry.get('data').set('title', 'From the handler') : entry,
      );

      expect(await reorder(['a', 'b'])).toEqual([{ 'pages/b.md': page(2, 'From the handler') }]);
    });

    it('does not commit when the order is the saved one', async () => {
      const { reorder } = setup({ 'pages/a.md': page(1), 'pages/b.md': page(2) });

      expect(await reorder(['a', 'b'])).toEqual([]);
    });

    it('keeps changes made after the page was opened', async () => {
      const files = { 'pages/a.md': page(1), 'pages/b.md': page(2), 'pages/c.md': page(3) };
      const { reorder } = setup(files);
      files['pages/b.md'] = page(2, 'New title');
      files['pages/new.md'] = page(4);
      delete files['pages/c.md'];

      expect(await reorder(['c', 'b', 'a'])).toEqual([
        { 'pages/b.md': page(1, 'New title'), 'pages/a.md': page(2) },
      ]);
    });

    it('keeps a change that is not in the listing yet', async () => {
      const { implementation, reorder } = setup({
        'pages/a.md': page(1),
        'pages/b.md': page(2, 'New title'),
      });
      implementation.allEntriesByFolder.mockResolvedValue([
        { file: { path: 'pages/a.md' }, data: page(1) },
        { file: { path: 'pages/b.md' }, data: page(2) },
      ]);

      expect(await reorder(['b', 'a'])).toEqual([
        { 'pages/b.md': page(1, 'New title'), 'pages/a.md': page(2) },
      ]);
    });

    it('keeps the place of an entry that was not on the page', async () => {
      const { reorder } = setup({
        'pages/a.md': page(1),
        'pages/new.md': page(2),
        'pages/b.md': page(3),
      });

      expect(await reorder(['b', 'a'])).toEqual([{ 'pages/b.md': page(1), 'pages/a.md': page(3) }]);
    });

    it('does not save anything when a file cannot be parsed', async () => {
      const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
      const { implementation, reorder } = setup({
        'pages/a.md': page(1),
        'pages/b.md': '---\ntitle: "Unclosed\nposition: 2\n---\nThe body\n',
      });

      await expect(reorder(['b', 'a'])).rejects.toThrow('Could not read pages/b.md');
      expect(implementation.persistEntry).not.toHaveBeenCalled();
      consoleError.mockRestore();
    });

    it('saves the number in the translations that exist', async () => {
      const { reorder } = setup(
        {
          'pages/a.en.md': page(1, 'One'),
          'pages/a.de.md': page(1, 'Eins'),
          'pages/b.en.md': page(2, 'Two'),
        },
        { i18n: { structure: 'multiple_files', locales: ['en', 'de'], default_locale: 'en' } },
      );

      expect(await reorder(['b', 'a'])).toEqual([
        {
          'pages/b.en.md': page(1, 'Two'),
          'pages/a.en.md': page(2, 'One'),
          'pages/a.de.md': page(2, 'Eins'),
        },
      ]);
    });

    it('does not save anything when a translation cannot be parsed', async () => {
      const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
      const { implementation, reorder } = setup(
        {
          'pages/a.en.md': page(1),
          'pages/a.de.md': '---\ntitle: "Unclosed\nposition: 1\n---\nThe body\n',
          'pages/b.en.md': page(2),
        },
        { i18n: { structure: 'multiple_files', locales: ['en', 'de'], default_locale: 'en' } },
      );

      await expect(reorder(['b', 'a'])).rejects.toThrow('Could not read pages/a.md');
      expect(implementation.persistEntry).not.toHaveBeenCalled();
      consoleError.mockRestore();
    });

    it('does not save anything when the default locale cannot be loaded', async () => {
      const { implementation, reorder } = setup(
        {
          'pages/a.en.md': page(1),
          'pages/a.de.md': page(1),
          'pages/b.en.md': page(2),
        },
        { i18n: { structure: 'multiple_files', locales: ['en', 'de'], default_locale: 'en' } },
      );
      const { getEntry } = implementation;
      implementation.getEntry = path =>
        path === 'pages/a.en.md' ? Promise.reject(new Error('Server error')) : getEntry(path);

      await expect(reorder(['b', 'a'])).rejects.toThrow('Could not read pages/a.md');
      expect(implementation.persistEntry).not.toHaveBeenCalled();
    });

    it('saves the number for each locale of a single file', async () => {
      function post(en, de) {
        const german = de ? `de:\n  title: Eins\n  position: ${de}\n` : '';
        return `---\nen:\n  title: One\n  position: ${en}\n${german}---\n`;
      }
      const { reorder } = setup(
        { 'pages/a.md': post(1, 1), 'pages/b.md': post(2) },
        { i18n: { structure: 'single_file', locales: ['en', 'de'], default_locale: 'en' } },
      );

      expect(await reorder(['b', 'a'])).toEqual([
        { 'pages/b.md': post(1), 'pages/a.md': post(2, 2) },
      ]);
    });
  });

  describe('persistMedia', () => {
    it('should persist media', async () => {
      const persistMediaResult = {};
      const implementation = {
        init: jest.fn(() => implementation),
        persistMedia: jest.fn().mockResolvedValue(persistMediaResult),
      };
      const config = { backend: { name: 'github' } };

      const backend = new Backend(implementation, { config, backendName: config.backend.name });
      const user = { login: 'login', name: 'name' };
      backend.currentUser = jest.fn().mockResolvedValue(user);

      const file = { path: 'static/media/image.png' };

      const result = await backend.persistMedia(config, file);
      expect(result).toBe(persistMediaResult);
      expect(implementation.persistMedia).toHaveBeenCalledTimes(1);
      expect(implementation.persistMedia).toHaveBeenCalledWith(
        { path: 'static/media/image.png' },
        { commitMessage: 'Upload “static/media/image.png”' },
      );
    });
  });

  describe('unpublishedEntry', () => {
    it('should return unpublished entry', async () => {
      const unpublishedEntryResult = {
        diffs: [{ path: 'src/posts/index.md', newFile: false }, { path: 'netlify.png' }],
      };
      const implementation = {
        init: jest.fn(() => implementation),
        unpublishedEntry: jest.fn().mockResolvedValue(unpublishedEntryResult),
        unpublishedEntryDataFile: jest
          .fn()
          .mockResolvedValueOnce('---\ntitle: "Hello World"\n---\n'),
        unpublishedEntryMediaFile: jest.fn().mockResolvedValueOnce({ id: '1' }),
      };
      const config = {
        media_folder: 'static/images',
      };

      const backend = new Backend(implementation, { config, backendName: 'github' });

      const collection = fromJS({
        name: 'posts',
        folder: 'src/posts',
        fields: [],
      });

      const state = {
        config,
        integrations: Map({}),
        mediaLibrary: Map({}),
      };

      const slug = 'slug';

      const result = await backend.unpublishedEntry(state, collection, slug);
      expect(result).toEqual({
        author: '',
        collection: 'posts',
        slug: '',
        path: 'src/posts/index.md',
        partial: false,
        raw: '---\ntitle: "Hello World"\n---\n',
        data: { title: 'Hello World' },
        meta: { path: 'src/posts/index.md' },
        i18n: {},
        label: null,
        isModification: true,
        mediaFiles: [{ id: '1', draft: true }],
        status: '',
        updatedOn: '',
      });
    });
  });

  describe('unpublishedEntries', () => {
    function notUnderWorkflow() {
      return Promise.reject(
        Object.assign(new Error('content is not under editorial workflow'), {
          name: 'EDITORIAL_WORKFLOW_ERROR',
          notUnderEditorialWorkflow: true,
        }),
      );
    }

    function backendWith(unpublishedEntry) {
      const implementation = {
        init: jest.fn(() => implementation),
        unpublishedEntries: jest.fn().mockResolvedValue(['posts/stray', 'posts/draft']),
        unpublishedEntry,
      };
      const backend = new Backend(implementation, { config: {}, backendName: 'gitlab' });
      backend.processUnpublishedEntry = jest.fn((collection, entryData) =>
        Promise.resolve({ slug: entryData.slug }),
      );
      return backend;
    }

    const collections = fromJS([{ name: 'posts' }]);

    it('skips an entry that is not under editorial workflow instead of failing the board', async () => {
      jest.spyOn(console, 'warn').mockImplementation(() => undefined);
      const backend = backendWith(
        jest.fn(({ id }) =>
          id === 'posts/stray'
            ? notUnderWorkflow()
            : Promise.resolve({ collection: 'posts', slug: 'draft' }),
        ),
      );

      await expect(backend.unpublishedEntries(collections)).resolves.toEqual({
        pagination: 0,
        entries: [{ slug: 'draft' }],
      });
    });

    it('still fails on any other error', async () => {
      const error = new Error('Network down');
      const backend = backendWith(jest.fn().mockRejectedValue(error));

      await expect(backend.unpublishedEntries(collections)).rejects.toBe(error);
    });
  });

  describe('generateUniqueSlug', () => {
    function postsCollection(overrides) {
      return fromJS({
        name: 'posts',
        fields: [{ name: 'title' }],
        type: FOLDER,
        folder: 'posts',
        slug: '{{slug}}',
        ...overrides,
      });
    }

    beforeEach(() => {
      jest.resetAllMocks();
    });

    it("should return unique slug when entry doesn't exist", async () => {
      const { sanitizeSlug } = require('../lib/urlHelper');
      sanitizeSlug.mockReturnValue('some-post-title');

      const implementation = {
        init: jest.fn(() => implementation),
        getEntry: jest.fn(() => Promise.resolve()),
      };

      const collection = fromJS({
        name: 'posts',
        fields: [
          {
            name: 'title',
          },
        ],
        type: FOLDER,
        folder: 'posts',
        slug: '{{slug}}',
        path: 'sub_dir/{{slug}}',
      });

      const entry = Map({
        title: 'some post title',
      });

      const backend = new Backend(implementation, { config: {}, backendName: 'github' });

      await expect(backend.generateUniqueSlug(collection, entry, Map({}), [])).resolves.toBe(
        'sub_dir/some-post-title',
      );
    });

    it('should return unique slug when entry exists', async () => {
      const { sanitizeSlug, sanitizeChar } = require('../lib/urlHelper');
      sanitizeSlug.mockReturnValue('some-post-title');
      sanitizeChar.mockReturnValue('-');

      const implementation = {
        init: jest.fn(() => implementation),
        getEntry: jest.fn(),
      };

      implementation.getEntry.mockResolvedValueOnce({ data: 'data' });
      implementation.getEntry.mockResolvedValueOnce();

      const collection = fromJS({
        name: 'posts',
        fields: [
          {
            name: 'title',
          },
        ],
        type: FOLDER,
        folder: 'posts',
        slug: '{{slug}}',
        path: 'sub_dir/{{slug}}',
      });

      const entry = Map({
        title: 'some post title',
      });

      const backend = new Backend(implementation, { config: {}, backendName: 'github' });

      await expect(backend.generateUniqueSlug(collection, entry, Map({}), [])).resolves.toBe(
        'sub_dir/some-post-title-1',
      );
    });

    it('should probe the localised path for multiple_files i18n collections', async () => {
      const { sanitizeSlug, sanitizeChar } = require('../lib/urlHelper');
      sanitizeSlug.mockReturnValue('some-post-title');
      sanitizeChar.mockReturnValue('-');

      const implementation = {
        init: jest.fn(() => implementation),
        // Only the localised file exists, which is the real shape on disk.
        getEntry: jest.fn(p =>
          p === 'posts/some-post-title.en.md' ? Promise.resolve({ data: 'data' }) : notFound(),
        ),
      };

      const collection = fromJS({
        name: 'posts',
        fields: [{ name: 'title' }],
        type: FOLDER,
        folder: 'posts',
        slug: '{{slug}}',
        i18n: { structure: 'multiple_files', locales: ['en', 'de'], default_locale: 'en' },
      });

      const backend = new Backend(implementation, { config: {}, backendName: 'github' });

      // Probing the unlocalised 'posts/some-post-title.md' would miss, and the
      // caller would reuse the slug and overwrite the existing entry.
      await expect(
        backend.generateUniqueSlug(collection, Map({ title: 'some post title' }), Map({}), []),
      ).resolves.toBe('some-post-title-1');

      expect(implementation.getEntry).toHaveBeenCalledWith('posts/some-post-title.en.md');
    });

    describe('length', () => {
      const encoder = new (require('util').TextEncoder)();
      const longVietnamese = 'hướng-dẫn-chăm-sóc-da-mặt-cho-làn-da-nhạy-cảm-'.repeat(20) + 'end';
      const collection = fromJS({
        name: 'posts',
        fields: [{ name: 'title' }],
        type: FOLDER,
        folder: 'posts',
        slug: '{{slug}}',
      });

      function bytes(str) {
        return encoder.encode(str).length;
      }

      it('caps a newly generated slug so its workflow branch is a valid ref', async () => {
        const { sanitizeSlug } = require('../lib/urlHelper');
        sanitizeSlug.mockReturnValue(longVietnamese);
        const implementation = { init: jest.fn(() => implementation), getEntry: notFound };
        const backend = new Backend(implementation, { config: {}, backendName: 'github' });

        const slug = await backend.generateUniqueSlug(
          collection,
          Map({ title: 'unused, sanitizeSlug is mocked' }),
          { slug: { encoding: 'unicode', sanitize_replacement: '-' } },
          [],
        );

        expect(bytes(slug)).toBeLessThanOrEqual(200);
        expect(bytes(`refs/heads/cms/posts/${slug}`)).toBeLessThanOrEqual(255);
        expect(slug).not.toMatch(/-$/);
        expect(longVietnamese.startsWith(slug)).toBe(true);
      });

      it('keeps the uniqueness suffix within the cap', async () => {
        const { sanitizeSlug, sanitizeChar } = require('../lib/urlHelper');
        sanitizeSlug.mockReturnValue('a'.repeat(300));
        sanitizeChar.mockReturnValue('-');
        const implementation = { init: jest.fn(() => implementation), getEntry: notFound };
        const backend = new Backend(implementation, { config: {}, backendName: 'github' });
        const taken = 'a'.repeat(200);

        const slug = await backend.generateUniqueSlug(
          collection,
          Map({ title: 'unused' }),
          { slug: { sanitize_replacement: '-' } },
          [taken],
        );

        expect(slug).toBe(`${'a'.repeat(198)}-1`);
      });

      it('leaves a slug from a custom path alone', async () => {
        const implementation = { init: jest.fn(() => implementation), getEntry: notFound };
        const backend = new Backend(implementation, { config: {}, backendName: 'github' });
        const customPath = `posts/${'d'.repeat(250)}/index.md`;

        const slug = await backend.generateUniqueSlug(
          collection.set('nested', fromJS({ depth: 10 })),
          Map({ title: 'unused' }),
          {},
          [],
          customPath,
        );

        expect(slug).toBe(`${'d'.repeat(250)}/index`);
      });
    });

    it('should fail the save when it cannot tell whether the entry exists', async () => {
      const { sanitizeSlug, sanitizeChar } = require('../lib/urlHelper');
      sanitizeSlug.mockReturnValue('some-post-title');
      sanitizeChar.mockReturnValue('-');

      const implementation = {
        init: jest.fn(() => implementation),
        // Not a 404 — the answer is unknown, not "absent".
        getEntry: jest
          .fn()
          .mockRejectedValue(Object.assign(new Error('API rate limit exceeded'), { status: 403 })),
      };

      const collection = fromJS({
        name: 'posts',
        fields: [{ name: 'title' }],
        type: FOLDER,
        folder: 'posts',
        slug: '{{slug}}',
      });

      const backend = new Backend(implementation, { config: {}, backendName: 'github' });

      // Reporting "absent" would overwrite; reporting "present" would spin the
      // uniqueness loop forever. Rejecting is the only safe answer.
      await expect(
        backend.generateUniqueSlug(collection, Map({ title: 'some post title' }), Map({}), []),
      ).rejects.toThrow('API rate limit exceeded');
    });
    it('should reject an existing slug when the collection collision policy is reject', async () => {
      const { sanitizeSlug } = require('../lib/urlHelper');
      sanitizeSlug.mockReturnValue('some-post-title');

      const implementation = {
        init: jest.fn(() => implementation),
        getEntry: jest.fn().mockResolvedValue({ data: 'data' }),
      };

      const collection = postsCollection({ path: '{{slug}}/index', slug_collision: 'reject' });
      const entry = Map({ title: 'some post title' });
      const backend = new Backend(implementation, { config: {}, backendName: 'github' });

      await expect(backend.generateUniqueSlug(collection, entry, Map({}), [])).rejects.toThrow(
        'An entry already exists at "posts/some-post-title/index.md". Change the entry identifier or path.',
      );
      expect(implementation.getEntry).toHaveBeenCalledTimes(1);
    });

    it('should reject a slug reserved by another loaded entry', async () => {
      const { sanitizeSlug } = require('../lib/urlHelper');
      sanitizeSlug.mockReturnValue('some-post-title');

      const implementation = {
        init: jest.fn(() => implementation),
        getEntry: jest.fn(),
      };

      const collection = postsCollection({ path: '{{slug}}/index', slug_collision: 'reject' });
      const entry = Map({ title: 'some post title' });
      const backend = new Backend(implementation, { config: {}, backendName: 'github' });

      await expect(
        backend.generateUniqueSlug(collection, entry, Map({}), List(['some-post-title/index'])),
      ).rejects.toThrow('An entry already exists at "posts/some-post-title/index.md"');
      expect(implementation.getEntry).not.toHaveBeenCalled();
    });

    it('should reject a slug reserved by an unpublished workflow entry', async () => {
      const { sanitizeSlug } = require('../lib/urlHelper');
      sanitizeSlug.mockReturnValue('some-post-title');

      const implementation = {
        init: jest.fn(() => implementation),
        unpublishedEntry: jest.fn().mockResolvedValue({ slug: 'some-post-title/index' }),
        getEntry: jest.fn(),
      };

      const collection = postsCollection({ path: '{{slug}}/index', slug_collision: 'reject' });
      const entry = Map({ title: 'some post title' });
      const config = { publish_mode: EDITORIAL_WORKFLOW };
      const backend = new Backend(implementation, { config, backendName: 'github' });

      await expect(backend.generateUniqueSlug(collection, entry, config, List())).rejects.toThrow(
        'An entry already exists at "posts/some-post-title/index.md"',
      );
      expect(implementation.unpublishedEntry).toHaveBeenCalledWith({
        collection: 'posts',
        slug: 'some-post-title/index',
      });
      expect(implementation.getEntry).not.toHaveBeenCalled();
    });

    it('should reject a slug published only at a non-default i18n locale path', async () => {
      const { sanitizeSlug } = require('../lib/urlHelper');
      sanitizeSlug.mockReturnValue('some-post-title');

      const implementation = {
        init: jest.fn(() => implementation),
        getEntry: jest.fn(path =>
          path === 'posts/fr/some-post-title.md' ? Promise.resolve({ data: 'data' }) : notFound(),
        ),
      };

      const collection = postsCollection({
        i18n: { structure: 'multiple_folders', locales: ['en', 'fr'], default_locale: 'en' },
        slug_collision: 'reject',
      });
      const entry = Map({ title: 'some post title' });
      const backend = new Backend(implementation, { config: {}, backendName: 'github' });

      await expect(backend.generateUniqueSlug(collection, entry, Map({}), List())).rejects.toThrow(
        'An entry already exists at "posts/some-post-title.md"',
      );
      expect(implementation.getEntry).toHaveBeenCalledWith('posts/en/some-post-title.md');
      expect(implementation.getEntry).toHaveBeenCalledWith('posts/fr/some-post-title.md');
    });

    it('should suffix an existing slug when the collision policy is suffix', async () => {
      const { sanitizeSlug, sanitizeChar } = require('../lib/urlHelper');
      sanitizeSlug.mockReturnValue('some-post-title');
      sanitizeChar.mockReturnValue('-');

      const implementation = {
        init: jest.fn(() => implementation),
        getEntry: jest
          .fn()
          .mockResolvedValueOnce({ data: 'data' })
          .mockResolvedValueOnce(undefined),
      };

      const collection = postsCollection({ path: 'sub_dir/{{slug}}', slug_collision: 'suffix' });
      const entry = Map({ title: 'some post title' });
      const backend = new Backend(implementation, { config: {}, backendName: 'github' });

      await expect(backend.generateUniqueSlug(collection, entry, Map({}), List())).resolves.toBe(
        'sub_dir/some-post-title-1',
      );
    });

    it('should suffix the slug placeholder before a fixed path filename', async () => {
      const { sanitizeSlug, sanitizeChar } = require('../lib/urlHelper');
      sanitizeSlug.mockReturnValue('some-post-title');
      sanitizeChar.mockReturnValue('-');

      const implementation = {
        init: jest.fn(() => implementation),
        getEntry: jest
          .fn()
          .mockResolvedValueOnce({ data: 'data' })
          .mockResolvedValueOnce({ data: 'data' })
          .mockResolvedValueOnce(undefined),
      };

      const collection = fromJS({
        name: 'posts',
        fields: [{ name: 'title' }],
        type: FOLDER,
        folder: 'posts',
        slug: '{{slug}}',
        path: '{{slug}}/index',
      });
      const entry = Map({ title: 'some post title' });
      const backend = new Backend(implementation, { config: {}, backendName: 'github' });

      await expect(backend.generateUniqueSlug(collection, entry, Map({}), [])).resolves.toBe(
        'some-post-title-2/index',
      );
      expect(implementation.getEntry).toHaveBeenNthCalledWith(1, 'posts/some-post-title/index.md');
      expect(implementation.getEntry).toHaveBeenNthCalledWith(
        2,
        'posts/some-post-title-1/index.md',
      );
      expect(implementation.getEntry).toHaveBeenNthCalledWith(
        3,
        'posts/some-post-title-2/index.md',
      );
    });

    it('keeps a nested collision candidate distinct within the byte cap', async () => {
      const { sanitizeSlug, sanitizeChar } = require('../lib/urlHelper');
      const longSlug = 'a'.repeat(210);
      sanitizeSlug.mockReturnValue(longSlug);
      sanitizeChar.mockReturnValue('-');

      const implementation = {
        init: jest.fn(() => implementation),
        getEntry: jest.fn().mockResolvedValue(undefined),
      };
      const collection = fromJS({
        name: 'posts',
        fields: [{ name: 'title' }],
        type: FOLDER,
        folder: 'posts',
        slug: '{{slug}}',
        path: '{{slug}}/index',
      });
      const backend = new Backend(implementation, { config: {}, backendName: 'github' });

      const result = await backend.generateUniqueSlug(
        collection,
        Map({ title: longSlug }),
        Map({}),
        List(['a'.repeat(200)]),
      );

      expect(result).not.toBe('a'.repeat(200));
      expect(Buffer.byteLength(result, 'utf8')).toBeLessThanOrEqual(200);
    });
  });

  describe('deleteEntry with i18n', () => {
    const collection = fromJS({
      name: 'posts',
      fields: [{ name: 'title' }],
      type: FOLDER,
      folder: 'posts',
      slug: '{{slug}}',
      i18n: { structure: 'multiple_files', locales: ['en', 'de', 'fr'], default_locale: 'en' },
    });

    function setup(getEntry, entity) {
      const implementation = {
        init: jest.fn(() => implementation),
        getEntry: jest.fn(getEntry),
        deleteFiles: jest.fn().mockResolvedValue(),
      };
      const backend = new Backend(implementation, { config: {}, backendName: 'github' });
      backend.currentUser = jest.fn().mockResolvedValue({ login: 'login', name: 'name' });
      backend.invokePreUnpublishEvent = jest.fn();
      backend.invokePostUnpublishEvent = jest.fn();
      const state = {
        config: { backend: { name: 'github' } },
        entries: fromJS({ entities: entity ? { 'posts.hello': entity } : {} }),
      };
      return { implementation, backend, state };
    }

    it('deletes only the locales the loaded entry has files for', async () => {
      // GitHub answers a missing file with empty content, not a 404.
      const { implementation, backend, state } = setup(() => Promise.resolve({ data: '' }), {
        slug: 'hello',
        i18nLocales: ['en', 'fr'],
      });

      await backend.deleteEntry(state, collection, 'hello');

      expect(implementation.deleteFiles).toHaveBeenCalledWith(
        ['posts/hello.en.md', 'posts/hello.fr.md'],
        expect.any(String),
      );
      // Only the locale not known to exist was checked.
      expect(implementation.getEntry).toHaveBeenCalledTimes(1);
      expect(implementation.getEntry).toHaveBeenCalledWith('posts/hello.de.md');
    });

    it('still deletes a translation written after the entry was loaded', async () => {
      const { implementation, backend, state } = setup(
        p => Promise.resolve({ data: p === 'posts/hello.de.md' ? '---\ntitle: Hallo\n---\n' : '' }),
        { slug: 'hello', i18nLocales: ['en'] },
      );

      await backend.deleteEntry(state, collection, 'hello');

      expect(implementation.deleteFiles).toHaveBeenCalledWith(
        ['posts/hello.en.md', 'posts/hello.de.md'],
        expect.any(String),
      );
    });

    it('checks every translation when the entry is not loaded, keeping the default locale', async () => {
      const { implementation, backend, state } = setup(p =>
        p === 'posts/hello.de.md'
          ? Promise.reject(Object.assign(new Error('Server Error'), { status: 500 }))
          : notFound(),
      );

      await backend.deleteEntry(state, collection, 'hello');

      // fr is a confirmed 404 and is skipped. de could not be checked, so it is
      // kept: a failed delete can be retried, an orphaned translation cannot.
      expect(implementation.deleteFiles).toHaveBeenCalledWith(
        ['posts/hello.en.md', 'posts/hello.de.md'],
        expect.any(String),
      );
      expect(implementation.getEntry).not.toHaveBeenCalledWith('posts/hello.en.md');
    });
  });

  describe('extractSearchFields', () => {
    it('should extract slug', () => {
      expect(extractSearchFields(['slug'])({ slug: 'entry-slug', data: {} })).toEqual(
        ' entry-slug',
      );
    });

    it('should extract path', () => {
      expect(extractSearchFields(['path'])({ path: 'entry-path', data: {} })).toEqual(
        ' entry-path',
      );
    });

    it('should extract fields', () => {
      expect(
        extractSearchFields(['title', 'order'])({ data: { title: 'Entry Title', order: 5 } }),
      ).toEqual(' Entry Title 5');
    });

    it('should extract nested fields', () => {
      expect(
        extractSearchFields(['nested.title'])({ data: { nested: { title: 'nested title' } } }),
      ).toEqual(' nested title');
    });
  });

  describe('search/query', () => {
    const collections = [
      fromJS({
        name: 'posts',
        folder: 'posts',
        fields: [
          { name: 'title', widget: 'string' },
          { name: 'short_title', widget: 'string' },
          { name: 'author', widget: 'string' },
          { name: 'description', widget: 'string' },
          { name: 'nested', widget: 'object', fields: { name: 'title', widget: 'string' } },
        ],
      }),
      fromJS({
        name: 'pages',
        folder: 'pages',
        fields: [
          { name: 'title', widget: 'string' },
          { name: 'short_title', widget: 'string' },
          { name: 'author', widget: 'string' },
          { name: 'description', widget: 'string' },
          { name: 'nested', widget: 'object', fields: { name: 'title', widget: 'string' } },
        ],
      }),
    ];

    const posts = [
      {
        path: 'posts/find-me.md',
        slug: 'find-me',
        data: {
          title: 'find me by title',
          short_title: 'find me by short title',
          author: 'find me by author',
          description: 'find me by description',
          nested: { title: 'find me by nested title' },
        },
      },
      { path: 'posts/not-me.md', slug: 'not-me', data: { title: 'not me' } },
    ];

    const pages = [
      {
        path: 'pages/find-me.md',
        slug: 'find-me',
        data: {
          title: 'find me by title',
          short_title: 'find me by short title',
          author: 'find me by author',
          description: 'find me by description',
          nested: { title: 'find me by nested title' },
        },
      },
      { path: 'pages/not-me.md', slug: 'not-me', data: { title: 'not me' } },
    ];

    const files = [
      {
        path: 'files/file1.md',
        slug: 'file1',
        data: {
          author: 'find me by author',
        },
      },
      {
        path: 'files/file2.md',
        slug: 'file2',
        data: {
          other: 'find me by other',
        },
      },
    ];

    const implementation = {
      init: () => implementation,
    };

    let backend;
    beforeEach(() => {
      backend = new Backend(implementation, { config: {}, backendName: 'github' });
      backend.listAllEntries = jest.fn(collection => {
        if (collection.get('name') === 'posts') {
          return Promise.resolve(posts);
        }
        if (collection.get('name') === 'pages') {
          return Promise.resolve(pages);
        }
        if (collection.get('name') === 'files') {
          return Promise.resolve(files);
        }
        return Promise.resolve([]);
      });
    });

    it('should search collections by title', async () => {
      const results = await backend.search(collections, 'find me by title');

      expect(results).toEqual({
        entries: [posts[0], pages[0]],
      });
    });

    it('should search collections by short title', async () => {
      const results = await backend.search(collections, 'find me by short title');

      expect(results).toEqual({
        entries: [posts[0], pages[0]],
      });
    });

    it('should search collections by author', async () => {
      const results = await backend.search(collections, 'find me by author');

      expect(results).toEqual({
        entries: [posts[0], pages[0]],
      });
    });

    it('should search collections by summary description', async () => {
      const results = await backend.search(
        collections.map(c => c.set('summary', '{{description}}')),
        'find me by description',
      );

      expect(results).toEqual({
        entries: [posts[0], pages[0]],
      });
    });

    it('should search in file collection using top level fields', async () => {
      const collections = [
        fromJS({
          name: 'files',
          files: [
            {
              name: 'file1',
              fields: [{ name: 'author', widget: 'string' }],
            },
            {
              name: 'file2',
              fields: [{ name: 'other', widget: 'string' }],
            },
          ],
          type: FILES,
        }),
      ];

      expect(await backend.search(collections, 'find me by author')).toEqual({
        entries: [files[0]],
      });
      expect(await backend.search(collections, 'find me by other')).toEqual({
        entries: [files[1]],
      });
    });

    it('should search other fields, including nested lists and objects', async () => {
      const filesCollection = fromJS({
        name: 'files',
        files: [{ name: 'links', fields: [{ name: 'links', widget: 'list' }] }],
        type: FILES,
      });
      const linkFile = {
        path: 'files/links.md',
        slug: 'links',
        data: { links: [{ label: 'Wilson Profile', url: 'https://example.com' }] },
      };
      const orgPost = { path: 'posts/org.md', slug: 'org', data: { title: 'A', org: 'Wilson' } };
      backend.listAllEntries = jest.fn(collection =>
        Promise.resolve(collection.get('name') === 'files' ? [linkFile] : [orgPost]),
      );

      expect(await backend.search([collections[0], filesCollection], 'wilson')).toEqual({
        entries: [orgPost, linkFile],
      });
    });

    describe('entry body', () => {
      const body =
        'The cat sat on the mat. Lorem ipsum dolor sit amet, consectetur adipiscing elit, ' +
        'sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim ' +
        'veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo.';
      const bodyPosts = [
        { path: 'posts/hello.md', slug: 'hello', data: { title: 'Hello world', body } },
      ];

      it('does not fuzzy-match the body on a backend that does not search it', async () => {
        backend.listAllEntries = jest.fn(() => Promise.resolve(bodyPosts));

        // "cast" is a subsequence of "cat sat", but not a substring of the body.
        expect(await backend.search([collections[0]], 'cast')).toEqual({ entries: [] });
      });

      it('finds a term that appears in the body', async () => {
        backend.listAllEntries = jest.fn(() => Promise.resolve(bodyPosts));

        expect(await backend.search([collections[0]], 'CAT SAT')).toEqual({ entries: bodyPosts });
      });

      it('matches the body on a backend that searches it server-side', async () => {
        const bodyImplementation = { init: () => bodyImplementation, searchesEntryBody: true };
        backend = new Backend(bodyImplementation, { config: {}, backendName: 'turbo-github' });
        backend.listAllEntries = jest.fn(() => Promise.resolve(bodyPosts));

        expect(await backend.search([collections[0]], 'cat')).toEqual({ entries: bodyPosts });
      });
    });

    it('should query collections by title', async () => {
      const results = await backend.query(collections[0], ['title'], 'find me by title');

      expect(results).toEqual({
        hits: [posts[0]],
        query: 'find me by title',
      });
    });

    it('should query collections by slug', async () => {
      const results = await backend.query(collections[0], ['slug'], 'find-me');

      expect(results).toEqual({
        hits: [posts[0]],
        query: 'find-me',
      });
    });

    it('should query collections by path', async () => {
      const results = await backend.query(collections[0], ['path'], 'posts/find-me.md');

      expect(results).toEqual({
        hits: [posts[0]],
        query: 'posts/find-me.md',
      });
    });

    it('should query collections by nested field', async () => {
      const results = await backend.query(
        collections[0],
        ['nested.title'],
        'find me by nested title',
      );

      expect(results).toEqual({
        hits: [posts[0]],
        query: 'find me by nested title',
      });
    });
  });

  describe('expandSearchEntries', () => {
    it('should expand entry with list to multiple entries', () => {
      const entry = {
        data: {
          field: {
            nested: {
              list: [
                { id: 1, name: '1' },
                { id: 2, name: '2' },
              ],
            },
          },
          list: [1, 2],
        },
      };

      expect(expandSearchEntries([entry], ['list.*', 'field.nested.list.*.name'])).toEqual([
        {
          data: {
            field: {
              nested: {
                list: [
                  { id: 1, name: '1' },
                  { id: 2, name: '2' },
                ],
              },
            },
            list: [1, 2],
          },
          field: 'list.0',
        },
        {
          data: {
            field: {
              nested: {
                list: [
                  { id: 1, name: '1' },
                  { id: 2, name: '2' },
                ],
              },
            },
            list: [1, 2],
          },
          field: 'list.1',
        },
        {
          data: {
            field: {
              nested: {
                list: [
                  { id: 1, name: '1' },
                  { id: 2, name: '2' },
                ],
              },
            },
            list: [1, 2],
          },
          field: 'field.nested.list.0.name',
        },
        {
          data: {
            field: {
              nested: {
                list: [
                  { id: 1, name: '1' },
                  { id: 2, name: '2' },
                ],
              },
            },
            list: [1, 2],
          },
          field: 'field.nested.list.1.name',
        },
      ]);
    });
  });

  describe('mergeExpandedEntries', () => {
    it('should merge entries and filter data', () => {
      const expanded = [
        {
          data: {
            field: {
              nested: {
                list: [
                  { id: 1, name: '1' },
                  { id: 2, name: '2' },
                  { id: 3, name: '3' },
                  { id: 4, name: '4' },
                ],
              },
            },
            list: [1, 2],
          },
          field: 'field.nested.list.0.name',
        },
        {
          data: {
            field: {
              nested: {
                list: [
                  { id: 1, name: '1' },
                  { id: 2, name: '2' },
                  { id: 3, name: '3' },
                  { id: 4, name: '4' },
                ],
              },
            },
            list: [1, 2],
          },
          field: 'field.nested.list.3.name',
        },
      ];

      expect(mergeExpandedEntries(expanded)).toEqual([
        {
          data: {
            field: {
              nested: {
                list: [
                  { id: 1, name: '1' },
                  { id: 4, name: '4' },
                ],
              },
            },
            list: [1, 2],
          },
        },
      ]);
    });

    it('should merge entries and filter data based on different fields', () => {
      const expanded = [
        {
          data: {
            field: {
              nested: {
                list: [
                  { id: 1, name: '1' },
                  { id: 2, name: '2' },
                  { id: 3, name: '3' },
                  { id: 4, name: '4' },
                ],
              },
            },
            list: [1, 2],
          },
          field: 'field.nested.list.0.name',
        },
        {
          data: {
            field: {
              nested: {
                list: [
                  { id: 1, name: '1' },
                  { id: 2, name: '2' },
                  { id: 3, name: '3' },
                  { id: 4, name: '4' },
                ],
              },
            },
            list: [1, 2],
          },
          field: 'field.nested.list.3.name',
        },
        {
          data: {
            field: {
              nested: {
                list: [
                  { id: 1, name: '1' },
                  { id: 2, name: '2' },
                  { id: 3, name: '3' },
                  { id: 4, name: '4' },
                ],
              },
            },
            list: [1, 2],
          },
          field: 'list.1',
        },
      ];

      expect(mergeExpandedEntries(expanded)).toEqual([
        {
          data: {
            field: {
              nested: {
                list: [
                  { id: 1, name: '1' },
                  { id: 4, name: '4' },
                ],
              },
            },
            list: [2],
          },
        },
      ]);
    });

    it('should merge entries and keep sort by entry index', () => {
      const expanded = [
        {
          data: {
            list: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
          },
          field: 'list.5',
        },
        {
          data: {
            list: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
          },
          field: 'list.0',
        },
        {
          data: {
            list: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
          },
          field: 'list.11',
        },
        {
          data: {
            list: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
          },
          field: 'list.1',
        },
      ];

      expect(mergeExpandedEntries(expanded)).toEqual([
        {
          data: {
            list: [5, 0, 11, 1],
          },
        },
      ]);
    });
  });

  describe('persistEntry with nested collections', () => {
    it('should pass hasSubfolders=true when subfolders is true (default)', async () => {
      const implementation = {
        init: jest.fn(() => implementation),
        persistEntry: jest.fn(),
      };

      const config = {
        backend: { commit_messages: {} },
      };
      const collection = Map({
        name: 'pages',
        type: FOLDER,
        folder: '_pages',
        create: true,
        fields: List([Map({ name: 'title', widget: 'string' })]),
        nested: Map({ depth: 10, subfolders: true }),
        meta: Map({ path: Map({ label: 'Path', widget: 'string' }) }),
      });
      // An existing entry with a folder of its own, so only the config decides
      const entryDraft = Map({
        entry: Map({
          slug: 'blog/test',
          path: '_pages/blog/test.md',
          data: Map({ title: 'Test' }),
          meta: Map({ path: 'blog' }),
        }),
      });
      const user = { login: 'user', name: 'User' };
      const backend = new Backend(implementation, { config, backendName: 'test' });

      backend.currentUser = jest.fn().mockResolvedValue(user);
      backend.entryToRaw = jest.fn().mockReturnValue('content');
      backend.generateUniqueSlug = jest.fn().mockResolvedValue('test-slug');
      backend.invokePreSaveEvent = jest.fn().mockResolvedValue(entryDraft.get('entry'));
      backend.invokePostSaveEvent = jest.fn().mockResolvedValue();

      await backend.persistEntry({
        config,
        collection,
        entryDraft,
        assetProxies: [],
        usedSlugs: List(),
      });

      expect(implementation.persistEntry).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          hasSubfolders: true,
        }),
      );
    });

    it('should pass hasSubfolders=false when subfolders is false', async () => {
      const implementation = {
        init: jest.fn(() => implementation),
        persistEntry: jest.fn(),
      };

      const config = {
        backend: { commit_messages: {} },
      };
      const collection = Map({
        name: 'pages',
        type: FOLDER,
        folder: '_pages',
        create: true,
        fields: List([Map({ name: 'title', widget: 'string' })]),
        nested: Map({ depth: 10, subfolders: false }),
        meta: Map({ path: Map({ label: 'Path', widget: 'string' }) }),
      });
      // An existing entry with a folder of its own, so only the config decides
      const entryDraft = Map({
        entry: Map({
          slug: 'blog/test',
          path: '_pages/blog/test.md',
          data: Map({ title: 'Test' }),
          meta: Map({ path: 'blog' }),
        }),
      });
      const user = { login: 'user', name: 'User' };
      const backend = new Backend(implementation, { config, backendName: 'test' });

      backend.currentUser = jest.fn().mockResolvedValue(user);
      backend.entryToRaw = jest.fn().mockReturnValue('content');
      backend.generateUniqueSlug = jest.fn().mockResolvedValue('test-slug');
      backend.invokePreSaveEvent = jest.fn().mockResolvedValue(entryDraft.get('entry'));
      backend.invokePostSaveEvent = jest.fn().mockResolvedValue();

      await backend.persistEntry({
        config,
        collection,
        entryDraft,
        assetProxies: [],
        usedSlugs: List(),
      });

      expect(implementation.persistEntry).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          hasSubfolders: false,
        }),
      );
    });

    it('should default to hasSubfolders=true when subfolders is not specified', async () => {
      const implementation = {
        init: jest.fn(() => implementation),
        persistEntry: jest.fn(),
      };

      const config = {
        backend: { commit_messages: {} },
      };
      const collection = Map({
        name: 'pages',
        type: FOLDER,
        folder: '_pages',
        create: true,
        fields: List([Map({ name: 'title', widget: 'string' })]),
        nested: Map({ depth: 10 }),
        meta: Map({ path: Map({ label: 'Path', widget: 'string' }) }),
      });
      // An existing entry with a folder of its own, so only the config decides
      const entryDraft = Map({
        entry: Map({
          slug: 'blog/test',
          path: '_pages/blog/test.md',
          data: Map({ title: 'Test' }),
          meta: Map({ path: 'blog' }),
        }),
      });
      const user = { login: 'user', name: 'User' };
      const backend = new Backend(implementation, { config, backendName: 'test' });

      backend.currentUser = jest.fn().mockResolvedValue(user);
      backend.entryToRaw = jest.fn().mockReturnValue('content');
      backend.generateUniqueSlug = jest.fn().mockResolvedValue('test-slug');
      backend.invokePreSaveEvent = jest.fn().mockResolvedValue(entryDraft.get('entry'));
      backend.invokePostSaveEvent = jest.fn().mockResolvedValue();

      await backend.persistEntry({
        config,
        collection,
        entryDraft,
        assetProxies: [],
        usedSlugs: List(),
      });

      expect(implementation.persistEntry).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          hasSubfolders: true,
        }),
      );
    });

    describe('saving under a meta path', () => {
      const config = { backend: { commit_messages: {} } };
      const collection = fromJS({
        name: 'pages',
        type: FOLDER,
        folder: '_pages',
        create: true,
        extension: 'md',
        fields: [{ name: 'title', widget: 'string' }],
        nested: { depth: 10 },
        meta: { path: { label: 'Path', widget: 'string', index_file: 'index' } },
      });

      // Paths are case sensitive in a git repository
      function existsAt(paths) {
        return jest.fn(path =>
          paths.includes(path) ? Promise.resolve({ data: 'data' }) : notFound(),
        );
      }

      function setup(getEntry = existsAt([])) {
        const implementation = {
          init: jest.fn(() => implementation),
          persistEntry: jest.fn(),
          getEntry,
        };
        const backend = new Backend(implementation, { config, backendName: 'test' });

        backend.currentUser = jest.fn().mockResolvedValue({ login: 'user', name: 'User' });
        backend.entryToRaw = jest.fn().mockReturnValue('content');
        backend.invokePreSaveEvent = jest.fn(entry => Promise.resolve(entry));
        backend.invokePostSaveEvent = jest.fn().mockResolvedValue();

        return { backend, implementation };
      }

      function persist(backend, entry, entryCollection = collection) {
        return backend.persistEntry({
          config,
          collection: entryCollection,
          entryDraft: fromJS({ entry }),
          assetProxies: [],
          usedSlugs: List(),
        });
      }

      describe('folders with uppercase characters', () => {
        it('should return a slug matching the path of a new entry', async () => {
          const { backend, implementation } = setup();

          const slug = await persist(backend, {
            data: { title: 'Test' },
            meta: { path: 'Guides/API' },
            newRecord: true,
          });

          expect(slug).toBe('Guides/API/index');
          expect(implementation.persistEntry.mock.calls[0][0].dataFiles[0].path).toBe(
            '_pages/Guides/API/index.md',
          );
        });

        it('should keep the slug of an existing entry', async () => {
          const { backend, implementation } = setup();

          const slug = await persist(backend, {
            slug: 'Guides/index',
            path: '_pages/Guides/index.md',
            data: { title: 'Test' },
            meta: { path: 'Guides' },
          });

          expect(slug).toBe('Guides/index');
          expect(implementation.persistEntry.mock.calls[0][0].dataFiles[0].newPath).toBeUndefined();
        });

        it('should refuse a new index file over an existing one', async () => {
          const { backend, implementation } = setup(existsAt(['_pages/Guides/index.md']));

          await expect(
            persist(backend, {
              data: { title: 'Test' },
              meta: { path: 'Guides' },
              newRecord: true,
            }),
          ).rejects.toThrow('An entry already exists at "_pages/Guides/index.md"');

          expect(implementation.getEntry).toHaveBeenNthCalledWith(1, '_pages/Guides/index.md');
          expect(implementation.persistEntry).not.toHaveBeenCalled();
        });

        it('should move a new entry named after a taken title aside instead of overwriting', async () => {
          const { sanitizeSlug, sanitizeChar } = require('../lib/urlHelper');
          sanitizeSlug.mockReturnValue('intro');
          sanitizeChar.mockReturnValue('-');
          const { backend, implementation } = setup(existsAt(['_pages/Guides/intro.md']));

          const slug = await persist(
            backend,
            { data: { title: 'Intro' }, meta: { path: 'Guides' }, newRecord: true },
            collection.deleteIn(['meta', 'path', 'index_file']),
          );

          expect(slug).toBe('Guides/intro-1');
          expect(implementation.persistEntry.mock.calls[0][0].dataFiles[0].path).toBe(
            '_pages/Guides/intro-1.md',
          );
        });
      });

      describe('with slug_collision reject', () => {
        const rejectCollection = collection
          .deleteIn(['meta', 'path', 'index_file'])
          .set('slug_collision', 'reject');
        const movedEntry = {
          slug: 'old/index',
          path: '_pages/old/index.md',
          data: { title: 'Test' },
          meta: { path: 'other' },
          newRecord: false,
        };

        it('should reject moving an existing entry onto another entry path', async () => {
          const { backend, implementation } = setup(jest.fn().mockResolvedValue({ data: 'data' }));

          await expect(persist(backend, movedEntry, rejectCollection)).rejects.toThrow(
            'An entry already exists at',
          );
          expect(implementation.persistEntry).not.toHaveBeenCalled();
        });

        it('should allow moving an existing entry to a free path', async () => {
          const { backend, implementation } = setup();

          await persist(backend, movedEntry, rejectCollection);
          expect(implementation.persistEntry).toHaveBeenCalled();
        });
      });

      // hasSubfolders tells the backend to move every file in the folder the
      // entry leaves. An entry directly in the collection folder shares that
      // folder with all the other entries, so they must not move with it.
      describe('moving an existing entry', () => {
        const flatLayout = collection.deleteIn(['meta', 'path', 'index_file']);

        function persistedOptions(implementation) {
          return implementation.persistEntry.mock.calls[0][1];
        }

        it('should move the entry folder along when the entry has one', async () => {
          const { backend, implementation } = setup();

          await persist(backend, {
            slug: 'about/index',
            path: '_pages/about/index.md',
            data: { title: 'About' },
            meta: { path: 'team/about' },
          });

          expect(implementation.persistEntry.mock.calls[0][0].dataFiles[0].newPath).toBe(
            '_pages/team/about/index.md',
          );
          expect(persistedOptions(implementation).hasSubfolders).toBe(true);
        });

        it('should move only the entry when it sits in the collection folder', async () => {
          const { backend, implementation } = setup();

          await persist(
            backend,
            {
              slug: 'about',
              path: '_pages/about.md',
              data: { title: 'About' },
              meta: { path: 'sub' },
            },
            flatLayout,
          );

          expect(implementation.persistEntry.mock.calls[0][0].dataFiles[0].newPath).toBe(
            '_pages/sub/about.md',
          );
          expect(persistedOptions(implementation).hasSubfolders).toBe(false);
        });

        it('should move only the entry when the collection is not nested', async () => {
          const { backend, implementation } = setup();

          await persist(
            backend,
            {
              slug: 'a/about',
              path: '_pages/a/about.md',
              data: { title: 'About' },
              meta: { path: 'b' },
            },
            flatLayout.delete('nested'),
          );

          expect(implementation.persistEntry.mock.calls[0][0].dataFiles[0].newPath).toBe(
            '_pages/b/about.md',
          );
          expect(persistedOptions(implementation).hasSubfolders).toBe(false);
        });
      });
    });
  });

  describe('listAllEntries locale siblings', () => {
    // A listing wants one file per entry, so the path regex it sends narrows to
    // the default locale. The EDITOR reads every locale as its own file, so a
    // backend that caches on the listing's selector caches `slug.en.md` and
    // misses `slug.de.md` and `slug.si.md` on every entry open. The extra
    // selector below is how such a backend learns which files those are.
    function collectionWithI18n(structure) {
      return fromJS({
        name: 'posts',
        type: FOLDER,
        folder: 'content/posts',
        extension: 'md',
        i18n: { structure, locales: ['en', 'de', 'si'], default_locale: 'en' },
      });
    }

    function backendWith(implementation) {
      return new Backend(implementation, { config: { backend: {} }, backendName: 'github' });
    }

    it('passes a selector for the locales the listing leaves out', async () => {
      const implementation = {
        init: jest.fn(() => implementation),
        allEntriesByFolder: jest.fn().mockResolvedValue([]),
      };
      const backend = backendWith(implementation);

      await backend.listAllEntries(collectionWithI18n('multiple_files'));

      const [, , , pathRegex, , siblingRegex] = implementation.allEntriesByFolder.mock.calls[0];

      // The listing selector takes the default locale and nothing else...
      expect(pathRegex.test('content/posts/slug.en.md')).toBe(true);
      expect(pathRegex.test('content/posts/slug.de.md')).toBe(false);

      // ...and the sibling selector is its exact complement across the
      // configured locales, so between them every locale file is accounted for
      // and none is claimed twice.
      expect(siblingRegex.test('content/posts/slug.de.md')).toBe(true);
      expect(siblingRegex.test('content/posts/slug.si.md')).toBe(true);
      expect(siblingRegex.test('content/posts/slug.en.md')).toBe(false);
    });

    it('passes no sibling selector when every locale lives in one file', async () => {
      const implementation = {
        init: jest.fn(() => implementation),
        allEntriesByFolder: jest.fn().mockResolvedValue([]),
      };
      const backend = backendWith(implementation);

      await backend.listAllEntries(collectionWithI18n('single_file'));

      const [, , , , , siblingRegex] = implementation.allEntriesByFolder.mock.calls[0];
      expect(siblingRegex).toBeUndefined();
    });

    it('passes no sibling selector for a collection without i18n', async () => {
      const implementation = {
        init: jest.fn(() => implementation),
        allEntriesByFolder: jest.fn().mockResolvedValue([]),
      };
      const backend = backendWith(implementation);

      await backend.listAllEntries(
        fromJS({ name: 'posts', type: FOLDER, folder: 'content/posts', extension: 'md' }),
      );

      const [, , , , , siblingRegex] = implementation.allEntriesByFolder.mock.calls[0];
      expect(siblingRegex).toBeUndefined();
    });
  });
});
