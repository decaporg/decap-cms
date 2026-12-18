import { beforeEach, describe, expect, it, vi } from 'vitest';

import TestBackend from '@/backends/test/implementation';
import { Backend } from '@/core/backend';
import { FOLDER } from '@/core/constants/collectionTypes';
import {
  getCustomFormatsExtensions,
  getCustomFormatsFormatters,
  getEntryCodec,
  getEntryCodecs,
} from '@/core/lib/registry';
import { yamlEntryCodec } from '@/entry-codecs/yaml/index';

vi.mock('../lib/registry');

/**
 * Unpublishing deletes the published files and saves the entry as a draft.
 * Whatever fails on the way, the entry must still be somewhere: published or
 * in the workflow. Driven against the in-memory test backend.
 */

const collection = {
  name: 'posts',
  type: FOLDER,
  folder: 'content/posts',
  format: 'yaml',
  extension: 'yml',
  fields: [{ name: 'title' }],
};

const config = {
  backend: { name: 'test' },
  media_folder: 'static/media',
  publish_mode: 'editorial_workflow',
};

const entry = {
  collection: 'posts',
  slug: 'hello',
  path: 'content/posts/hello.yml',
  data: { title: 'Hello' },
  meta: {},
  mediaFiles: [],
};

function setup() {
  const implementation = new TestBackend(config as never, { initialWorkflowStatus: 'draft' });
  const backend = new Backend({ init: () => implementation } as never, {
    backendName: 'test',
    config: config as never,
  });
  backend.currentUser = vi.fn().mockResolvedValue({ login: 'login', name: 'name' });
  const state = {
    config,
    integrations: {},
    mediaLibrary: { files: [] },
    entries: { entities: { 'posts.hello': entry } },
  };
  return { backend, implementation, state };
}

/** Makes the backend fail every save that `fails` picks, and only those. */
function failSaves(implementation: TestBackend, fails: (useWorkflow: boolean) => boolean) {
  const persist = implementation.persistEntry.bind(implementation);
  vi.spyOn(implementation, 'persistEntry').mockImplementation((payload, options) =>
    fails(Boolean(options.useWorkflow)) ? Promise.reject(new Error('Branch already exists')) : persist(payload, options)
  );
}

function published() {
  return (window.repoFiles as Record<string, any>).content?.posts?.['hello.yml']?.content;
}

function draft() {
  return window.repoFilesUnpublished['posts/hello'];
}

beforeEach(() => {
  vi.mocked(getEntryCodecs).mockImplementation(() => [yamlEntryCodec]);
  vi.mocked(getEntryCodec).mockImplementation(name => (name === yamlEntryCodec.name ? yamlEntryCodec : undefined));
  vi.mocked(getCustomFormatsExtensions).mockImplementation(() => ({}));
  vi.mocked(getCustomFormatsFormatters).mockImplementation(() => ({}));
  window.repoFiles = { content: { posts: { 'hello.yml': { content: 'title: Hello\n' } } } } as never;
  window.repoFilesUnpublished = {} as never;
});

describe('Backend.unpublishEntry', () => {
  it('moves the entry from the published files into a draft ready to publish', async () => {
    const { backend, state } = setup();

    await backend.unpublishEntry(state, collection as never, 'hello');

    expect(published()).toBeUndefined();
    // Saved after the delete, the draft adds the file: publishing it brings
    // the entry back.
    expect(draft()).toMatchObject({
      status: 'pending_publish',
      diffs: [{ path: 'content/posts/hello.yml', content: 'title: Hello\n', newFile: true }],
    });
  });

  it('puts the published entry back when the draft cannot be saved', async () => {
    const { backend, implementation, state } = setup();
    failSaves(implementation, useWorkflow => useWorkflow);

    await expect(backend.unpublishEntry(state, collection as never, 'hello')).rejects.toThrow(
      'Branch already exists',
    );

    expect(published()).toBe('title: Hello\n');
    expect(draft()).toBeUndefined();
  });

  it('says where the entry is when putting it back fails as well', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { backend, implementation, state } = setup();
    failSaves(implementation, () => true);

    await expect(backend.unpublishEntry(state, collection as never, 'hello')).rejects.toThrow(
      /Branch already exists\. Restoring the published entry failed too .*repository history/,
    );
  });

  it('deletes nothing when the entry is not loaded', async () => {
    const { backend, state } = setup();

    await expect(
      backend.unpublishEntry({ ...state, entries: { entities: {} } }, collection as never, 'hello'),
    ).rejects.toThrow("isn't loaded");

    expect(published()).toBe('title: Hello\n');
  });
});
