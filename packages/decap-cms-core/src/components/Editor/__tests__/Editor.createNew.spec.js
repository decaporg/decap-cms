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
  function renderEditorAt(path, extraProps) {
    history.push(path);
    const editor = createRef();
    render(
      <Router history={history}>
        <Switch>
          <Route
            path="/collections/:name/new"
            render={({ location }) => (
              <Editor
                {...props}
                {...extraProps}
                ref={editor}
                location={location}
                newEntry={true}
                entry={null}
              />
            )}
          />
          <Route
            path="/collections/:name/entries/*"
            render={({ location, match }) => (
              <Editor
                {...props}
                {...extraProps}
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

  // The save itself: only "create new" stays at the address it was started from.
  function mockSave(isDraftCurrent = true) {
    props.persistEntry.mockImplementationOnce(async (collection, { createNew } = {}) => {
      if (!createNew) navigateToEntry('posts', 'saved');
      return isDraftCurrent;
    });
  }

  beforeEach(() => {
    jest.spyOn(window, 'confirm').mockReturnValue(true);
  });

  afterEach(() => {
    window.confirm.mockReturnValue(true);
    act(() => history.push('/'));
    window.confirm.mockRestore();
  });

  it.each([
    ['create new', false],
    ['duplicate', true],
  ])('creates one empty draft after saving a new entry with "%s"', async (_, duplicate) => {
    const editor = renderEditorAt('/collections/posts/new');
    mockSave();

    await act(() => editor.current.handlePersistEntry({ createNew: true, duplicate }));

    expect(history.location.pathname).toBe('/collections/posts/new');
    expect(props.createEmptyDraft).toHaveBeenCalledTimes(1);
    expect(props.createDraftDuplicateFromEntry).toHaveBeenCalledTimes(duplicate ? 1 : 0);
  });

  it('creates an empty draft when the address of the new entry ends with a slash', async () => {
    const editor = renderEditorAt('/collections/posts/new/');
    mockSave();

    await act(() => editor.current.handlePersistEntry({ createNew: true }));

    expect(props.createEmptyDraft).toHaveBeenCalledTimes(1);
  });

  it('creates one empty draft after saving an existing entry', async () => {
    const editor = renderEditorAt('/collections/posts/entries/saved');
    mockSave();

    await act(() => editor.current.handlePersistEntry({ createNew: true }));

    expect(history.location.pathname).toBe('/collections/posts/new');
    expect(props.createEmptyDraft).toHaveBeenCalledTimes(1);
  });

  it.each(['/collections/posts/new', '/collections/posts/entries/other'])(
    'stays at %s when the user moved on during the save',
    async path => {
      const editor = renderEditorAt('/collections/posts/new');
      act(() => history.push('/collections/posts/entries/saved'));
      act(() => history.push(path));
      jest.clearAllMocks();
      const { location } = history;
      mockSave(false);

      await act(() => editor.current.handlePersistEntry({ createNew: true, duplicate: true }));

      expect(history.location).toBe(location);
      expect(props.createEmptyDraft).not.toHaveBeenCalled();
      expect(props.createDraftDuplicateFromEntry).not.toHaveBeenCalled();
    },
  );

  it('leaves a new entry opened during the save alone while its draft is still loading', async () => {
    const editor = renderEditorAt('/collections/posts/entries/saved');
    let finishSaving;
    props.persistEntry.mockReturnValueOnce(new Promise(resolve => (finishSaving = resolve)));
    const saving = editor.current.handlePersistEntry({ createNew: true, duplicate: true });
    act(() => history.push('/collections/posts/new'));

    await act(async () => {
      finishSaving(true);
      await saving;
    });

    expect(props.createEmptyDraft).toHaveBeenCalledTimes(1);
    expect(props.createDraftDuplicateFromEntry).not.toHaveBeenCalled();
  });

  it('keeps the draft when the user chooses to stay on the page', async () => {
    const editor = renderEditorAt('/collections/posts/new', { hasChanged: true });
    window.confirm.mockReturnValue(false);
    mockSave();

    await act(() => editor.current.handlePersistEntry({ createNew: true, duplicate: true }));

    expect(window.confirm).toHaveBeenCalledTimes(1);
    expect(props.createEmptyDraft).not.toHaveBeenCalled();
    expect(props.createDraftDuplicateFromEntry).not.toHaveBeenCalled();
  });
});
