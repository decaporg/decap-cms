import { List, Map, fromJS } from 'immutable';

import {
  commitMessageFormatter,
  prepareSlug,
  getSlugFormatter,
  slugFormatter,
  previewUrlFormatter,
  entryPreviewPath,
  summaryFormatter,
  folderFormatter,
  truncateSlug,
  slugByteBudget,
  utf8ByteLength,
  MAX_SLUG_BYTES,
} from '../formatters';

jest.spyOn(console, 'warn').mockImplementation(() => {});
jest.mock('../../reducers/collections');

describe('formatters', () => {
  describe('commitMessageFormatter', () => {
    const config = {
      backend: {
        name: 'git-gateway',
      },
    };

    beforeEach(() => {
      jest.clearAllMocks();
    });

    it('should return default commit message on create, label_singular', () => {
      const collection = Map({ label_singular: 'Collection' });

      expect(
        commitMessageFormatter('create', config, {
          slug: 'doc-slug',
          path: 'file-path',
          collection,
        }),
      ).toEqual('Create Collection “doc-slug”');
    });

    it('should return default commit message on create, label', () => {
      const collection = Map({ label: 'Collections' });

      expect(
        commitMessageFormatter('update', config, {
          slug: 'doc-slug',
          path: 'file-path',
          collection,
        }),
      ).toEqual('Update Collections “doc-slug”');
    });

    it('should return default commit message on delete', () => {
      const collection = Map({ label_singular: 'Collection' });

      expect(
        commitMessageFormatter('delete', config, {
          slug: 'doc-slug',
          path: 'file-path',
          collection,
        }),
      ).toEqual('Delete Collection “doc-slug”');
    });

    it('should return default commit message on uploadMedia', () => {
      const collection = Map({});

      expect(
        commitMessageFormatter('uploadMedia', config, {
          slug: 'doc-slug',
          path: 'file-path',
          collection,
        }),
      ).toEqual('Upload “file-path”');
    });

    it('should return default commit message on deleteMedia', () => {
      const collection = Map({});

      expect(
        commitMessageFormatter('deleteMedia', config, {
          slug: 'doc-slug',
          path: 'file-path',
          collection,
        }),
      ).toEqual('Delete “file-path”');
    });

    it('should log warning on unknown variable', () => {
      const config = {
        backend: {
          commit_messages: {
            create: 'Create {{collection}} “{{slug}}” with "{{unknown variable}}"',
          },
        },
      };
      const collection = Map({ label_singular: 'Collection' });
      expect(
        commitMessageFormatter('create', config, {
          slug: 'doc-slug',
          path: 'file-path',
          collection,
        }),
      ).toEqual('Create Collection “doc-slug” with ""');
      expect(console.warn).toHaveBeenCalledTimes(1);
      expect(console.warn).toHaveBeenCalledWith(
        'Ignoring unknown variable “unknown variable” in commit message template.',
      );
    });

    it('should return custom commit message on update', () => {
      const config = {
        backend: {
          commit_messages: {
            update: 'Custom commit message',
          },
        },
      };
      const collection = Map({});
      expect(
        commitMessageFormatter('update', config, {
          slug: 'doc-slug',
          path: 'file-path',
          collection,
        }),
      ).toEqual('Custom commit message');
    });

    it('should use empty values if "authorLogin" and "authorName" are missing in commit message', () => {
      const config = {
        backend: {
          commit_messages: {
            update: '{{author-login}} - {{author-name}}: Create {{collection}} “{{slug}}”',
          },
        },
      };
      const collection = Map({ label_singular: 'Collection' });
      expect(
        commitMessageFormatter(
          'update',
          config,
          {
            slug: 'doc-slug',
            path: 'file-path',
            collection,
          },
          true,
        ),
      ).toEqual(' - : Create Collection “doc-slug”');
    });

    it('should return custom create message with author information', () => {
      const config = {
        backend: {
          commit_messages: {
            create: '{{author-login}} - {{author-name}}: Create {{collection}} “{{slug}}”',
          },
        },
      };
      const collection = Map({ label_singular: 'Collection' });
      expect(
        commitMessageFormatter(
          'create',
          config,
          {
            slug: 'doc-slug',
            path: 'file-path',
            collection,
            authorLogin: 'user-login',
            authorName: 'Test User',
          },
          true,
        ),
      ).toEqual('user-login - Test User: Create Collection “doc-slug”');
    });

    it('should return custom open authoring message', () => {
      const config = {
        backend: {
          commit_messages: {
            openAuthoring: '{{author-login}} - {{author-name}}: {{message}}',
          },
        },
      };
      const collection = Map({ label_singular: 'Collection' });
      expect(
        commitMessageFormatter(
          'create',
          config,
          {
            slug: 'doc-slug',
            path: 'file-path',
            collection,
            authorLogin: 'user-login',
            authorName: 'Test User',
          },
          true,
        ),
      ).toEqual('user-login - Test User: Create Collection “doc-slug”');
    });

    it('should use empty values if "authorLogin" and "authorName" are missing in open authoring message', () => {
      const config = {
        backend: {
          commit_messages: {
            openAuthoring: '{{author-login}} - {{author-name}}: {{message}}',
          },
        },
      };
      const collection = Map({ label_singular: 'Collection' });
      expect(
        commitMessageFormatter(
          'create',
          config,
          {
            slug: 'doc-slug',
            path: 'file-path',
            collection,
          },
          true,
        ),
      ).toEqual(' - : Create Collection “doc-slug”');
    });

    it('should log warning on unknown variable in open authoring template', () => {
      const config = {
        backend: {
          commit_messages: {
            openAuthoring: '{{author-email}}: {{message}}',
          },
        },
      };
      const collection = Map({ label_singular: 'Collection' });
      commitMessageFormatter(
        'create',
        config,
        {
          slug: 'doc-slug',
          path: 'file-path',
          collection,
          authorLogin: 'user-login',
          authorName: 'Test User',
        },
        true,
      );

      expect(console.warn).toHaveBeenCalledTimes(1);
      expect(console.warn).toHaveBeenCalledWith(
        'Ignoring unknown variable “author-email” in open authoring message template.',
      );
    });

    it('should return commit with trailer when signoff_commits is enabled', () => {
      const collection = Map({ label_singular: 'Collection' });
      const config = {
        backend: {
          signoff_commits: true,
        },
      };

      expect(
        commitMessageFormatter('create', config, {
          slug: 'doc-slug',
          path: 'file-path',
          collection,
          authorName: 'Test User',
          authorEmail: 'test-user@example.org',
        }),
      ).toEqual(
        'Create Collection “doc-slug”\n\nSigned-off-by: Test User <test-user@example.org>\n',
      );
    });
  });

  describe('prepareSlug', () => {
    it('should trim slug', () => {
      expect(prepareSlug(' slug ')).toBe('slug');
    });

    it('should lowercase slug', () => {
      expect(prepareSlug('Slug')).toBe('slug');
    });

    it('should remove single quotes', () => {
      expect(prepareSlug(`sl'ug`)).toBe('slug');
    });

    it('should replace periods with slashes', () => {
      expect(prepareSlug(`sl.ug`)).toBe('sl-ug');
    });
  });

  const slugConfig = {
    encoding: 'unicode',
    clean_accents: false,
    sanitize_replacement: '-',
  };

  describe('slugFormatter', () => {
    const date = new Date('2020-01-01T13:28:27.679Z').valueOf();
    jest.spyOn(Date, 'now').mockImplementation(() => date);

    const { selectIdentifier } = require('../../reducers/collections');

    beforeEach(() => {
      jest.clearAllMocks();
    });

    it('should format with default pattern', () => {
      selectIdentifier.mockReturnValueOnce('title');
      expect(slugFormatter(Map(), Map({ title: 'Post Title' }), slugConfig)).toBe('post-title');
    });

    it('should format with date', () => {
      selectIdentifier.mockReturnValueOnce('title');

      expect(
        slugFormatter(
          Map({ slug: '{{year}}-{{month}}-{{day}}_{{slug}}' }),
          Map({ title: 'Post Title' }),
          slugConfig,
        ),
      ).toBe('2020-01-01_post-title');
    });

    it('should format with entry field', () => {
      selectIdentifier.mockReturnValueOnce('slug');

      expect(
        slugFormatter(
          Map({ slug: '{{fields.slug}}' }),
          Map({ title: 'Post Title', slug: 'entry-slug' }),
          slugConfig,
        ),
      ).toBe('entry-slug');
    });

    it('should allow filters in slug templates', () => {
      selectIdentifier.mockReturnValueOnce('published');

      expect(
        slugFormatter(
          Map({ slug: "{{published | date('MM-DD')}}" }),
          Map({ title: 'Post Title', published: new Date(date) }),
          slugConfig,
        ),
      ).toBe('01-01');
    });

    it('should see date filters applied to date from entry if it exists', () => {
      const { selectInferredField } = require('../../reducers/collections');
      selectInferredField.mockReturnValue('date');
      const entryDate = new Date('2026-10-20T13:28:27.679Z');

      expect(
        slugFormatter(
          Map({ slug: '{{year}}-{{month}}-{{day}}-{{title}}' }),
          Map({ date: entryDate, title: 'post title' }),
          slugConfig,
        ),
      ).toBe('2026-10-20-post-title');
    });

    it('should see date filters applied to publishDate from entry if it exists', () => {
      const { selectInferredField } = require('../../reducers/collections');
      selectInferredField.mockReturnValue('publishDate');
      const entryDate = new Date('2026-10-20T13:28:27.679Z');

      expect(
        slugFormatter(
          Map({ slug: '{{year}}-{{month}}-{{day}}-{{title}}' }),
          Map({ publishDate: entryDate, title: 'post title' }),
          slugConfig,
        ),
      ).toBe('2026-10-20-post-title');
    });

    it('should return slug', () => {
      selectIdentifier.mockReturnValueOnce('title');

      expect(
        slugFormatter(Map({ slug: '{{slug}}' }), Map({ title: 'Post Title' }), slugConfig),
      ).toBe('post-title');
    });

    it('should return slug with path', () => {
      selectIdentifier.mockReturnValueOnce('title');

      expect(
        slugFormatter(
          Map({ slug: '{{year}}-{{month}}-{{day}}-{{slug}}', path: 'sub_dir/{{year}}/{{slug}}' }),
          Map({ title: 'Post Title' }),
          slugConfig,
        ),
      ).toBe('sub_dir/2020/2020-01-01-post-title');
    });

    it('should only sanitize template variables', () => {
      selectIdentifier.mockReturnValueOnce('title');

      expect(
        slugFormatter(
          Map({
            slug: '{{year}}-{{month}}-{{day}}-{{slug}}.en',
            path: 'sub_dir/{{year}}/{{slug}}',
          }),
          Map({ title: 'Post Title' }),
          slugConfig,
        ),
      ).toBe('sub_dir/2020/2020-01-01-post-title.en');
    });

    it(`should replace '.' in path with -`, () => {
      selectIdentifier.mockReturnValueOnce('title');

      expect(
        slugFormatter(
          Map({
            slug: '{{slug}}.en',
            path: '../dir/{{slug}}',
          }),
          Map({ title: 'Post Title' }),
          slugConfig,
        ),
      ).toBe('--/dir/post-title.en');
    });
  });

  describe('getSlugFormatter', () => {
    const date = new Date('2020-01-01T13:28:27.679Z').valueOf();
    jest.spyOn(Date, 'now').mockImplementation(() => date);

    const { selectIdentifier } = require('../../reducers/collections');

    beforeEach(() => {
      jest.clearAllMocks();
    });

    it('should apply a suffix to a slug without a path template', () => {
      selectIdentifier.mockReturnValueOnce('title');

      expect(
        getSlugFormatter(Map({ slug: '{{slug}}' }), Map({ title: 'Post Title' }), slugConfig)('-1'),
      ).toBe('post-title-1');
    });

    it('should apply a suffix to the slug placeholder before the rest of the path', () => {
      selectIdentifier.mockReturnValueOnce('title');

      expect(
        getSlugFormatter(
          Map({ slug: '{{slug}}', path: '{{ slug }}/index' }),
          Map({ title: 'Post Title' }),
          slugConfig,
        )('-1'),
      ).toBe('post-title-1/index');
    });

    it('should apply a suffix to the identifier field placeholder in the path', () => {
      selectIdentifier.mockReturnValueOnce('title');

      expect(
        getSlugFormatter(
          Map({ slug: '{{year}}-{{slug}}', path: '{{title}}/index' }),
          Map({ title: 'Post Title' }),
          slugConfig,
        )('-1'),
      ).toBe('post-title-1/index');
    });

    it('should apply a suffix to every slug placeholder', () => {
      selectIdentifier.mockReturnValueOnce('title');

      expect(
        getSlugFormatter(
          Map({ slug: '{{slug}}', path: '{{slug}}/{{slug}}' }),
          Map({ title: 'Post Title' }),
          slugConfig,
        )('-1'),
      ).toBe('post-title-1/post-title-1');
    });

    it('should apply a suffix to a filtered slug placeholder', () => {
      selectIdentifier.mockReturnValueOnce('title');

      expect(
        getSlugFormatter(
          Map({ slug: '{{slug}}', path: '{{slug | upper}}/index' }),
          Map({ title: 'Post Title' }),
          slugConfig,
        )('-1'),
      ).toBe('post-title-1/index');
    });

    it('should not apply a suffix to variables that only start with the identifier field', () => {
      selectIdentifier.mockReturnValueOnce('title');

      expect(
        getSlugFormatter(
          Map({ slug: '{{slug}}', path: '{{title_short}}/index' }),
          Map({ title: 'Post Title', title_short: 'Short' }),
          slugConfig,
        )('-1'),
      ).toBe('short/index-1');
    });

    it('should apply a suffix to the complete path when it has no slug placeholder', () => {
      selectIdentifier.mockReturnValueOnce('title');

      expect(
        getSlugFormatter(
          Map({ slug: '{{slug}}', path: 'sub_dir/{{year}}/index' }),
          Map({ title: 'Post Title' }),
          slugConfig,
        )('-1'),
      ).toBe('sub_dir/2020/index-1');
    });

    it('should resolve the date once for every suffix', () => {
      selectIdentifier.mockReturnValueOnce('title');
      const formatSlug = getSlugFormatter(
        Map({ slug: '{{year}}-{{month}}-{{day}}-{{slug}}', path: '{{year}}/{{slug}}' }),
        Map({ title: 'Post Title' }),
        slugConfig,
      );

      expect(formatSlug()).toBe('2020/2020-01-01-post-title');
      expect(formatSlug('-1')).toBe('2020/2020-01-01-post-title-1');
      expect(Date.now).toHaveBeenCalledTimes(1);
    });
  });

  describe('slug length', () => {
    const { selectIdentifier } = require('../../reducers/collections');
    const vietnamese = 'Hướng dẫn chăm sóc da mặt cho làn da nhạy cảm '.repeat(20);
    const encoder = new (require('util').TextEncoder)();

    function bytes(str) {
      return encoder.encode(str).length;
    }

    it('counts bytes the way UTF-8 does', () => {
      expect(utf8ByteLength('abc')).toBe(3);
      expect(utf8ByteLength(vietnamese)).toBe(bytes(vietnamese));
      expect(utf8ByteLength('😀')).toBe(4);
    });

    it('caps a long Vietnamese title in bytes and ends on a word', () => {
      selectIdentifier.mockReturnValueOnce('title');
      const slug = slugFormatter(Map(), Map({ title: vietnamese }), slugConfig);
      expect(bytes(slug)).toBeGreaterThan(MAX_SLUG_BYTES);

      const truncated = truncateSlug(slug, MAX_SLUG_BYTES, slugConfig);

      expect(bytes(truncated)).toBeLessThanOrEqual(MAX_SLUG_BYTES);
      expect(truncated).not.toMatch(/[-_./\s]$/);
      expect(slug.startsWith(truncated)).toBe(true);
      // Nothing was mangled on the way: re-encoding round-trips.
      expect(Buffer.from(truncated, 'utf8').toString('utf8')).toBe(truncated);
    });

    it('caps a long ASCII title', () => {
      selectIdentifier.mockReturnValueOnce('title');
      const slug = slugFormatter(
        Map(),
        Map({ title: 'A rather long post title '.repeat(20) }),
        slugConfig,
      );

      const truncated = truncateSlug(slug, MAX_SLUG_BYTES, slugConfig);

      expect(truncated.length).toBeLessThanOrEqual(MAX_SLUG_BYTES);
      expect(truncated).not.toMatch(/[-_./\s]$/);
      expect(slug.startsWith(truncated)).toBe(true);
    });

    it('leaves a slug within the budget alone', () => {
      expect(truncateSlug('post-title', MAX_SLUG_BYTES, slugConfig)).toBe('post-title');
    });

    it('never splits a surrogate pair', () => {
      // 3 bytes of ASCII, then 4-byte emoji: a 5-byte cut lands inside the second.
      expect(truncateSlug('abc😀😀', 9, slugConfig)).toBe('abc😀');
      expect(truncateSlug('abc😀😀', 8, slugConfig)).toBe('abc😀');
      expect(truncateSlug('abc😀😀', 6, slugConfig)).toBe('abc');
    });

    it('drops separators the cut leaves at the end, including a custom replacement', () => {
      expect(truncateSlug('one-two-three', 8, slugConfig)).toBe('one-two');
      expect(truncateSlug('dir/sub/name', 8, slugConfig)).toBe('dir/sub');
      expect(truncateSlug('one__two__three', 10, { sanitize_replacement: '__' })).toBe('one__two');
    });

    it('keeps the editorial workflow branch within what GitHub accepts', () => {
      const collection = Map({ name: 'x'.repeat(100) });

      const budget = slugByteBudget(collection, {});

      expect(budget).toBeLessThan(MAX_SLUG_BYTES);
      expect(bytes(`refs/heads/cms/${collection.get('name')}/`) + budget).toBeLessThanOrEqual(255);
    });

    it('makes room for the repository under open authoring', () => {
      const collection = Map({ name: 'posts' });
      const config = { backend: { open_authoring: true, repo: `owner/${'r'.repeat(80)}` } };

      const budget = slugByteBudget(collection, config);

      expect(bytes(`refs/heads/cms/${config.backend.repo}/posts/`) + budget).toBeLessThanOrEqual(
        255,
      );
    });

    it('allows the full budget for a short collection name', () => {
      expect(slugByteBudget(Map({ name: 'posts' }), {})).toBe(MAX_SLUG_BYTES);
    });
  });

  describe('previewUrlFormatter', () => {
    it('should return undefined when missing baseUrl', () => {
      expect(previewUrlFormatter('')).toBeUndefined();
    });

    it('should return baseUrl for collection with no preview_path', () => {
      expect(previewUrlFormatter('https://www.example.com', Map({}))).toBe(
        'https://www.example.com',
      );
    });

    it('should return preview url based on preview_path and preview_path_date_field', () => {
      const date = new Date('2020-01-02T13:28:27.679Z');
      expect(
        previewUrlFormatter(
          'https://www.example.com',
          Map({
            preview_path: '{{year}}/{{slug}}/{{title}}/{{fields.slug}}',
            preview_path_date_field: 'customDateField',
          }),
          'backendSlug',
          Map({ data: Map({ customDateField: date, slug: 'entrySlug', title: 'title' }) }),
          slugConfig,
        ),
      ).toBe('https://www.example.com/2020/backendslug/title/entryslug');
    });

    it('should return preview url for files in file collection', () => {
      const file = Map({ name: 'about-file', preview_path: '{{slug}}/{{fields.slug}}/{{title}}' });

      const { getFileFromSlug } = require('../../reducers/collections');
      getFileFromSlug.mockReturnValue(file);

      expect(
        previewUrlFormatter(
          'https://www.example.com',
          Map({
            preview_path: '{{slug}}/{{title}}/{{fields.slug}}',
            type: 'file_based_collection',
            files: List([file]),
          }),
          'backendSlug',
          Map({ data: Map({ slug: 'about-the-project', title: 'title' }), slug: 'about-file' }),
          slugConfig,
        ),
      ).toBe('https://www.example.com/backendslug/about-the-project/title');
    });

    it('should return preview url for files in file collection when defined on file-level only', () => {
      const file = Map({ name: 'about-file', preview_path: '{{slug}}/{{fields.slug}}/{{title}}' });

      const { getFileFromSlug } = require('../../reducers/collections');
      getFileFromSlug.mockReturnValue(file);

      expect(
        previewUrlFormatter(
          'https://www.example.com',
          Map({
            type: 'file_based_collection',
            files: List([file]),
          }),
          'backendSlug',
          Map({ data: Map({ slug: 'about-the-project', title: 'title' }), slug: 'about-file' }),
          slugConfig,
        ),
      ).toBe('https://www.example.com/backendslug/about-the-project/title');
    });

    it('should fall back to collection preview url for files in file collection', () => {
      const file = Map({ name: 'about-file' });

      const { getFileFromSlug } = require('../../reducers/collections');
      getFileFromSlug.mockReturnValue(file);

      expect(
        previewUrlFormatter(
          'https://www.example.com',
          Map({
            preview_path: '{{slug}}/{{title}}/{{fields.slug}}',
            type: 'file_based_collection',
            files: List([file]),
          }),
          'backendSlug',
          Map({ data: Map({ slug: 'about-the-project', title: 'title' }), slug: 'about-file' }),
          slugConfig,
        ),
      ).toBe('https://www.example.com/backendslug/title/about-the-project');
    });

    it('should infer date field when preview_path_date_field is not configured', () => {
      const { selectInferredField } = require('../../reducers/collections');
      selectInferredField.mockReturnValue('date');

      const date = new Date('2020-01-02T13:28:27.679Z');
      expect(
        previewUrlFormatter(
          'https://www.example.com',
          fromJS({
            name: 'posts',
            preview_path: '{{year}}/{{month}}/{{slug}}/{{title}}/{{fields.slug}}',
          }),
          'backendSlug',
          Map({ data: Map({ date, slug: 'entrySlug', title: 'title' }) }),
          slugConfig,
        ),
      ).toBe('https://www.example.com/2020/01/backendslug/title/entryslug');
    });

    it('should compile filename and extension template values', () => {
      expect(
        previewUrlFormatter(
          'https://www.example.com',
          Map({
            preview_path: 'posts/{{filename}}.{{extension}}',
          }),
          'backendSlug',
          Map({ data: Map({}), path: 'src/content/posts/title.md' }),
          slugConfig,
        ),
      ).toBe('https://www.example.com/posts/title.md');
    });

    it('should compile the dirname template value to empty in a regular collection', () => {
      expect(
        previewUrlFormatter(
          'https://www.example.com',
          Map({
            folder: '_portfolio',
            preview_path: 'portfolio/{{dirname}}',
          }),
          'backendSlug',
          Map({ data: Map({}), path: '_portfolio/i-am-the-slug.md' }),
          slugConfig,
        ),
      ).toBe('https://www.example.com/portfolio/');
    });

    it('should compile dirname template value when in a nested collection', () => {
      expect(
        previewUrlFormatter(
          'https://www.example.com',
          Map({
            folder: '_portfolio',
            preview_path: 'portfolio/{{dirname}}',
            nested: { depth: 100 },
            meta: { path: { widget: 'string', label: 'Path', index_file: 'index' } },
          }),
          'backendSlug',
          Map({ data: Map({}), path: '_portfolio/drawing/i-am-the-slug/index.md' }),
          slugConfig,
        ),
      ).toBe('https://www.example.com/portfolio/drawing/i-am-the-slug');
    });

    it('should compile dirname template value when the folder has regex characters', () => {
      expect(
        previewUrlFormatter(
          'https://www.example.com',
          Map({
            folder: 'app/(blog)/posts',
            preview_path: 'blog/{{dirname}}',
            nested: { depth: 100 },
            meta: { path: { widget: 'string', label: 'Path', index_file: 'index' } },
          }),
          'backendSlug',
          Map({ data: Map({}), path: 'app/(blog)/posts/drawing/i-am-the-slug/index.md' }),
          slugConfig,
        ),
      ).toBe('https://www.example.com/blog/drawing/i-am-the-slug');
    });

    it('should log error and ignore preview_path when date is missing', () => {
      jest.spyOn(console, 'error').mockImplementation(() => {});
      expect(
        previewUrlFormatter(
          'https://www.example.com',
          Map({
            name: 'posts',
            preview_path: '{{year}}',
            preview_path_date_field: 'date',
          }),
          'backendSlug',
          Map({ data: Map({}) }),
          slugConfig,
        ),
      ).toBe('https://www.example.com');

      expect(console.error).toHaveBeenCalledTimes(1);
      expect(console.error).toHaveBeenCalledWith(
        'Collection "posts" configuration error:\n  `preview_path_date_field` must be a field with a valid date. Ignoring `preview_path`.',
      );
    });

    it('should preserve slashes in value when configured', () => {
      expect(
        previewUrlFormatter(
          'https://www.example.com',
          Map({
            preview_path: 'prefix/{{value}}',
            preview_path_preserve_slashes: true,
          }),
          'backendSlug',
          Map({ data: Map({ value: 'nested/value' }) }),
          slugConfig,
        ),
      ).toBe('https://www.example.com/prefix/nested/value');
    });

    it('should sanitize slashes in value when not configured', () => {
      expect(
        previewUrlFormatter(
          'https://www.example.com',
          Map({
            preview_path: 'prefix/{{value}}',
          }),
          'backendSlug',
          Map({ data: Map({ value: 'nested/value' }) }),
          slugConfig,
        ),
      ).toBe('https://www.example.com/prefix/nested-value');
    });

    it('should preserve slashes in value for nested collections by default', () => {
      expect(
        previewUrlFormatter(
          'https://www.example.com',
          Map({
            preview_path: 'prefix/{{value}}',
            nested: { depth: 10 },
          }),
          'backendSlug',
          Map({ data: Map({ value: 'nested/value' }) }),
          slugConfig,
        ),
      ).toBe('https://www.example.com/prefix/nested/value');
    });

    it('should sanitize slashes in value for nested collections when explicitly disabled', () => {
      expect(
        previewUrlFormatter(
          'https://www.example.com',
          Map({
            preview_path: 'prefix/{{value}}',
            nested: { depth: 10 },
            preview_path_preserve_slashes: false,
          }),
          'backendSlug',
          Map({ data: Map({ value: 'nested/value' }) }),
          slugConfig,
        ),
      ).toBe('https://www.example.com/prefix/nested-value');
    });
  });

  describe('entryPreviewPath', () => {
    // Feeds the "your change is live" notification's link, so it can point at
    // the entry rather than the site's home page — see actions/deployStatus.ts.
    it('returns only the path, never the sentinel base', () => {
      const date = new Date('2020-01-02T13:28:27.679Z');
      const path = entryPreviewPath(
        Map({
          preview_path: '{{year}}/{{slug}}',
          preview_path_date_field: 'customDateField',
        }),
        'backendSlug',
        Map({ data: Map({ customDateField: date, slug: 'entrySlug', title: 'title' }) }),
        slugConfig,
      );

      expect(path).toBe('/2020/backendslug');
      expect(path).not.toContain('invalid');
      expect(path).not.toContain('https://');
    });

    // Without a preview_path the formatter hands back the base unchanged, and
    // a link to the site root dressed up as a link to the entry is worse than
    // the plain site link the notification already falls back to.
    it('returns undefined for a collection with no preview_path', () => {
      expect(entryPreviewPath(Map({}), 'slug', Map({ data: Map({}) }), slugConfig)).toBeUndefined();
    });

    it('returns undefined rather than throwing on a template it cannot compile', () => {
      expect(() =>
        entryPreviewPath(
          Map({ preview_path: '{{unknown_field}}' }),
          'slug',
          Map({ data: Map({}) }),
          slugConfig,
        ),
      ).not.toThrow();
    });

    // previewUrlFormatter joins base and path with an unconditional `/`, so a
    // template cannot reach the host position — this stays a path.
    it('keeps a host-looking template in the path, where it belongs', () => {
      expect(
        entryPreviewPath(
          Map({ preview_path: '.example.com/evil' }),
          'slug',
          Map({ data: Map({}) }),
          slugConfig,
        ),
      ).toBe('/.example.com/evil');
    });
  });

  describe('summaryFormatter', () => {
    it('should return summary from template', () => {
      const { selectInferredField } = require('../../reducers/collections');
      selectInferredField.mockReturnValue('date');

      const date = new Date('2020-01-02T13:28:27.679Z');
      const entry = fromJS({ data: { date, title: 'title' } });
      const collection = fromJS({ fields: [{ name: 'date', widget: 'date' }] });

      expect(summaryFormatter('{{title}}-{{year}}', entry, collection)).toBe('title-2020');
    });

    it('should handle filename and extension variables', () => {
      const { selectInferredField } = require('../../reducers/collections');
      selectInferredField.mockReturnValue('date');

      const date = new Date('2020-01-02T13:28:27.679Z');
      const entry = fromJS({ path: 'post.md', data: { date, title: 'title' } });
      const collection = fromJS({ fields: [{ name: 'date', widget: 'date' }] });

      expect(
        summaryFormatter('{{title}}-{{year}}-{{filename}}.{{extension}}', entry, collection),
      ).toBe('title-2020-post.md');
    });

    it('should handle the dirname variable in a regular collection', () => {
      const { selectInferredField } = require('../../reducers/collections');
      selectInferredField.mockReturnValue('date');

      const date = new Date('2020-01-02T13:28:27.679Z');
      const entry = fromJS({
        path: '_portfolio/drawing.md',
        data: { date, title: 'title' },
      });
      const collection = fromJS({
        folder: '_portfolio',
        fields: [{ name: 'date', widget: 'date' }],
      });

      expect(summaryFormatter('{{dirname}}/{{title}}-{{year}}', entry, collection)).toBe(
        '/title-2020',
      );
    });

    it('should handle the dirname variable in a nested collection', () => {
      const { selectInferredField } = require('../../reducers/collections');
      selectInferredField.mockReturnValue('date');

      const date = new Date('2020-01-02T13:28:27.679Z');
      const entry = fromJS({
        path: '_portfolio/drawing/index.md',
        data: { date, title: 'title' },
      });
      const collection = fromJS({
        folder: '_portfolio',
        nested: { depth: 100 },
        meta: { path: { widget: 'string', label: 'Path', index_file: 'index' } },
        fields: [{ name: 'date', widget: 'date' }],
      });

      expect(summaryFormatter('{{dirname}}/{{title}}-{{year}}', entry, collection)).toBe(
        'drawing/title-2020',
      );
    });

    it('should handle the dirname variable when the folder has regex characters', () => {
      const { selectInferredField } = require('../../reducers/collections');
      selectInferredField.mockReturnValue('date');

      const date = new Date('2020-01-02T13:28:27.679Z');
      const collection = fromJS({
        folder: 'docs/c++',
        nested: { depth: 100 },
        meta: { path: { widget: 'string', label: 'Path', index_file: 'index' } },
        fields: [{ name: 'date', widget: 'date' }],
      });
      const entry = fromJS({
        path: 'docs/c++/drawing/index.md',
        data: { date, title: 'title' },
      });

      expect(summaryFormatter('{{dirname}}/{{title}}-{{year}}', entry, collection)).toBe(
        'drawing/title-2020',
      );
    });
  });

  describe('folderFormatter', () => {
    it('should return folder is entry is undefined', () => {
      expect(folderFormatter('static/images', undefined)).toBe('static/images');
    });

    it('should return folder is entry data is undefined', () => {
      expect(folderFormatter('static/images', Map({}))).toBe('static/images');
    });

    it('should return formatted folder', () => {
      const { selectIdentifier } = require('../../reducers/collections');
      selectIdentifier.mockReturnValue('title');

      const entry = fromJS({
        path: 'content/en/hosting-and-deployment/deployment-with-nanobox.md',
        data: { title: 'Deployment With NanoBox', category: 'Hosting And Deployment' },
      });
      const collection = fromJS({});

      expect(
        folderFormatter(
          '../../../{{media_folder}}/{{category}}/{{slug}}',
          entry,
          collection,
          'static/images',
          'media_folder',
          slugConfig,
        ),
      ).toBe('../../../static/images/hosting-and-deployment/deployment-with-nanobox');
    });

    it('should compile filename template value', () => {
      const entry = fromJS({
        path: 'content/en/hosting-and-deployment/deployment-with-nanobox.md',
        data: { category: 'Hosting And Deployment' },
      });
      const collection = fromJS({});

      expect(
        folderFormatter(
          '../../../{{media_folder}}/{{category}}/{{filename}}',
          entry,
          collection,
          'static/images',
          'media_folder',
          slugConfig,
        ),
      ).toBe('../../../static/images/hosting-and-deployment/deployment-with-nanobox');
    });

    it('should compile extension template value', () => {
      const entry = fromJS({
        path: 'content/en/hosting-and-deployment/deployment-with-nanobox.md',
        data: { category: 'Hosting And Deployment' },
      });
      const collection = fromJS({});

      expect(
        folderFormatter(
          '{{extension}}',
          entry,
          collection,
          'static/images',
          'media_folder',
          slugConfig,
        ),
      ).toBe('md');
    });

    it('should compile dirname template value in a regular collection', () => {
      const entry = fromJS({
        path: 'content/en/hosting-and-deployment/deployment-with-nanobox.md',
        data: { category: 'Hosting And Deployment' },
      });
      const collection = fromJS({
        folder: 'content/en/',
      });

      expect(
        folderFormatter(
          '{{dirname}}',
          entry,
          collection,
          'static/images',
          'media_folder',
          slugConfig,
        ),
      ).toBe('hosting-and-deployment');
    });

    it('should compile dirname template value in a nested collection', () => {
      const entry = fromJS({
        path: '_portfolio/drawing/i-am-the-slug/index.md',
        data: { category: 'Hosting And Deployment' },
      });
      const collection = fromJS({
        folder: '_portfolio',
        nested: { depth: 100 },
        meta: { path: { widget: 'string', label: 'Path', index_file: 'index' } },
        fields: [{ name: 'date', widget: 'date' }],
      });

      expect(
        folderFormatter(
          '{{dirname}}',
          entry,
          collection,
          'static/images',
          'media_folder',
          slugConfig,
        ),
      ).toBe('drawing/i-am-the-slug');
    });

    it('should compile dirname template value when the folder has regex characters', () => {
      const entry = fromJS({
        path: 'docs/c++/drawing/i-am-the-slug/index.md',
        data: { category: 'Hosting And Deployment' },
      });
      const collection = fromJS({
        folder: 'docs/c++',
        nested: { depth: 100 },
        meta: { path: { widget: 'string', label: 'Path', index_file: 'index' } },
        fields: [{ name: 'date', widget: 'date' }],
      });

      expect(
        folderFormatter(
          '{{dirname}}',
          entry,
          collection,
          'static/images',
          'media_folder',
          slugConfig,
        ),
      ).toBe('drawing/i-am-the-slug');
    });
  });
});
