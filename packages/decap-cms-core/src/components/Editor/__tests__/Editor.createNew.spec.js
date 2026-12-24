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

  it.each(['/collections/posts/new/', '/collections/posts/NEW'])(
    'creates an empty draft after saving at %s, which the router also accepts',
    async path => {
      const editor = renderEditorAt(path);
      mockSave();

      await act(() => editor.current.handlePersistEntry({ createNew: true }));

      expect(props.createEmptyDraft).toHaveBeenCalledTimes(1);
    },
  );

  it('creates one empty draft after saving an existing entry', async () => {
    const editor = renderEditorAt('/collections/posts/entries/saved');
    mockSave();

    await act(() => editor.current.handlePersistEntry({ createNew: true }));

    expect(history.location.pathname).toBe('/collections/posts/new');
    expect(props.createEmptyDraft).toHaveBeenCalledTimes(1);
  });

  describe('when the user goes to another page during the save', () => {
    async function saveAndMoveTo(path, isDraftCurrent) {
      const editor = renderEditorAt('/collections/posts/new');
      let finishSaving;
      props.persistEntry.mockReturnValueOnce(new Promise(resolve => (finishSaving = resolve)));
      const saving = editor.current.handlePersistEntry({ createNew: true, duplicate: true });
      act(() => history.push(path));
      jest.clearAllMocks();

      await act(async () => {
        finishSaving(isDraftCurrent);
        await saving;
      });
    }

    it.each(['/collections/posts/new', '/collections/posts/entries/other'])(
      'leaves another draft at %s alone',
      async path => {
        await saveAndMoveTo(path, false);

        expect(history.location.pathname).toBe(path);
        expect(props.createEmptyDraft).not.toHaveBeenCalled();
        expect(props.createDraftDuplicateFromEntry).not.toHaveBeenCalled();
      },
    );

    it.each(['/collections/pages/new', '/collections/posts/entries/saved'])(
      'creates one empty draft when %s still holds the saved one',
      async path => {
        await saveAndMoveTo(path, true);

        expect(history.location.pathname).toBe('/collections/posts/new');
        expect(props.createEmptyDraft).toHaveBeenCalledTimes(1);
        expect(props.createEmptyDraft).toHaveBeenCalledWith(props.collection, '');
        expect(props.createDraftDuplicateFromEntry).toHaveBeenCalledTimes(1);
      },
    );
  });

  it('waits for the empty draft that returning to a new entry already started', async () => {
    const editor = renderEditorAt('/collections/posts/new');
    let finishSaving;
    props.persistEntry.mockReturnValueOnce(new Promise(resolve => (finishSaving = resolve)));
    const saving = editor.current.handlePersistEntry({ createNew: true, duplicate: true });
    act(() => history.push('/collections/posts/entries/saved'));
    act(() => history.push('/collections/posts/new'));

    await act(async () => {
      finishSaving(true);
      await saving;
    });

    expect(props.createEmptyDraft).toHaveBeenCalledTimes(1);
    expect(props.createDraftDuplicateFromEntry).toHaveBeenCalledTimes(1);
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
