import { applyMiddleware, combineReducers, legacy_createStore as createStore } from 'redux';
import { thunk } from 'redux-thunk';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { discardDraft, emptyDraftCreated, loadEntry } from '@/core/actions/entries';
import * as backendModule from '@/core/backend';
import entryDraft from '@/core/reducers/entryDraft';
import { createEntry } from '@/core/valueObjects/Entry';
import queryCore from '@/lib/util/queryCore';

vi.mock('../../backend');
vi.mock('../mediaLibrary');

/**
 * decaporg #8065: opening an entry and moving on before it loads must not put
 * that entry in the next editor, where saving would overwrite it.
 */
describe('loadEntry after the user moved on', () => {
  const collection = { name: 'posts' } as never;

  beforeEach(() => {
    queryCore.clear();
  });

  function setup() {
    const answers: Record<string, () => void> = {};
    vi.mocked(backendModule.currentBackend).mockReturnValue({
      getEntry: (_state: unknown, _collection: unknown, slug: string) =>
        new Promise(resolve => {
          answers[slug] = () => resolve(createEntry('posts', slug, `posts/${slug}.md`, { data: { title: slug } }));
        }),
    } as never);
    const store = createStore(
      combineReducers({
        config: (state = {}) => state,
        mediaLibrary: (state = { isLoading: false }) => state,
        entryDraft,
      }) as never,
      applyMiddleware(thunk),
    );
    function open(slug: string) {
      return store.dispatch(loadEntry(collection, slug) as never) as unknown as Promise<void>;
    }
    async function answer(slug: string, load: Promise<void>) {
      await vi.waitFor(() => expect(answers[slug]).toBeDefined());
      answers[slug]();
      await load;
    }
    return { store, open, answer, draft: () => (store.getState() as any).entryDraft.entry };
  }

  it('keeps the new entry form empty when the old entry answers late', async () => {
    const { store, open, answer, draft } = setup();

    const loadingA = open('a');
    store.dispatch(discardDraft()); // Back
    store.dispatch(emptyDraftCreated(createEntry('posts', '', '', { data: {} }))); // New Post
    await answer('a', loadingA);

    expect(draft()).toMatchObject({ newRecord: true, slug: '' });
  });

  it('shows the entry in the address when an earlier one answers after it', async () => {
    const { store, open, answer, draft } = setup();

    const loadingA = open('a');
    store.dispatch(discardDraft()); // Back
    const loadingB = open('b');
    await answer('b', loadingB);
    await answer('a', loadingA);

    expect(draft().slug).toBe('b');
  });
});
