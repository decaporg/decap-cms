import { createRef } from 'react';
import { act, render } from '@testing-library/react';
import { fromJS } from 'immutable';
import { Route, Router, Switch } from 'react-router-dom';

import { Editor } from '../Editor';
import { history, navigateToEntry } from '../../../routing/history';

// eslint-disable-next-line react/display-name
jest.mock('../EditorInterface', () => () => <mock-editor-interface />);
jest.mock('decap-cms-ui-default', () => ({ Loader: () => <mock-loader /> }));

describe('Editor "create new" after a save', () => {
  const props = {
    boundGetAsset: jest.fn(),
    changeDraftField: jest.fn(),
    changeDraftFieldValidation: jest.fn(),
    collection: fromJS({ name: 'posts' }),
    collectionEntriesLoaded: true,
    createDraftDuplicateFromEntry: jest.fn(),
    createEmptyDraft: jest.fn(),
    deleteEntry: jest.fn(),
    deleteLocalBackup: jest.fn(),
    deleteUnpublishedEntry: jest.fn(),
    deployPreview: fromJS({}),
    discardDraft: jest.fn(),
    entryDraft: fromJS({ entry: { collection: 'posts', slug: 'saved', data: {} } }),
    fields: fromJS([]),
    loadDeployPreview: jest.fn(),
    loadEntries: jest.fn(),
    loadEntry: jest.fn(),
    logoutUser: jest.fn(),
    persistEntry: jest.fn(),
    persistLocalBackup: jest.fn(),
    publishUnpublishedEntry: jest.fn(),
    retrieveLocalBackup: jest.fn(),
    showDelete: true,
    t: jest.fn(key => key),
    updateUnpublishedEntryStatus: jest.fn(),
    user: fromJS({}),
  };
  const savedEntry = fromJS({ isFetching: false, data: {} });

  // The routes keep one Editor mounted between a new and an existing entry, as in App.
  function renderEditorAt(path) {
    history.push(path);
    const editor = createRef();
    render(
      <Router history={history}>
        <Switch>
          <Route
            path="/collections/:name/new"
            render={({ location }) => (
              <Editor {...props} ref={editor} location={location} newEntry={true} entry={null} />
            )}
          />
          <Route
            path="/collections/:name/entries/*"
            render={({ location, match }) => (
              <Editor
                {...props}
                ref={editor}
                location={location}
                newEntry={false}
                slug={match.params[0]}
                entry={savedEntry}
              />
            )}
          />
        </Switch>
      </Router>,
    );
    jest.clearAllMocks();
    return editor;
  }

  afterEach(() => {
    act(() => history.push('/'));
  });

  it.each([
    ['create new', false],
    ['duplicate', true],
  ])('creates one empty draft after saving a new entry with "%s"', async (_, duplicate) => {
    const editor = renderEditorAt('/collections/posts/new');
    props.persistEntry.mockImplementationOnce(async () => navigateToEntry('posts', 'saved'));

    await act(() => editor.current.handlePersistEntry({ createNew: true, duplicate }));

    expect(history.location.pathname).toBe('/collections/posts/new');
    expect(props.createEmptyDraft).toHaveBeenCalledTimes(1);
    expect(props.createDraftDuplicateFromEntry).toHaveBeenCalledTimes(duplicate ? 1 : 0);
  });

  it('creates one empty draft after saving an existing entry', async () => {
    const editor = renderEditorAt('/collections/posts/entries/saved');
    props.persistEntry.mockResolvedValueOnce();

    await act(() => editor.current.handlePersistEntry({ createNew: true }));

    expect(props.createEmptyDraft).toHaveBeenCalledTimes(1);
  });

  it('keeps a draft started while an existing entry was still being saved', async () => {
    const editor = renderEditorAt('/collections/posts/entries/saved');
    let finishSaving;
    props.persistEntry.mockReturnValueOnce(new Promise(resolve => (finishSaving = resolve)));
    const saving = editor.current.handlePersistEntry({ createNew: true });
    act(() => history.push('/collections/posts/new'));
    expect(props.createEmptyDraft).toHaveBeenCalledTimes(1);

    await act(async () => {
      finishSaving();
      await saving;
    });

    expect(props.createEmptyDraft).toHaveBeenCalledTimes(1);
  });

  it('keeps the draft when the address moves again after "create new"', async () => {
    const editor = renderEditorAt('/collections/posts/new');
    props.persistEntry.mockImplementationOnce(async () => navigateToEntry('posts', 'saved'));
    await act(() => editor.current.handlePersistEntry({ createNew: true }));

    act(() => history.push('/collections/posts/new?title=other'));

    expect(props.createEmptyDraft).toHaveBeenCalledTimes(1);
  });
});
