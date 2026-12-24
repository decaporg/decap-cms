import { createRef } from 'react';
import { render } from '@testing-library/react';
import { fromJS } from 'immutable';

import { Editor } from '../Editor';
import { history, navigateToNewEntry } from '../../../routing/history';

jest.mock('lodash/debounce', () => {
  const flush = jest.fn();
  const cancel = jest.fn();
  return func => {
    func.flush = flush;
    func.cancel = cancel;
    return func;
  };
});
// eslint-disable-next-line react/display-name
jest.mock('../EditorInterface', () => props => <mock-editor-interface {...props} />);
jest.mock('decap-cms-ui-default', () => {
  return {
    // eslint-disable-next-line react/display-name
    Loader: props => <mock-loader {...props} />,
  };
});
jest.mock('../../../routing/history');

describe('Editor', () => {
  const props = {
    boundGetAsset: jest.fn(),
    changeDraftField: jest.fn(),
    changeDraftFieldValidation: jest.fn(),
    collection: fromJS({ name: 'posts' }),
    createDraftDuplicateFromEntry: jest.fn(),
    createEmptyDraft: jest.fn(),
    discardDraft: jest.fn(),
    entry: fromJS({}),
    entryDraft: fromJS({}),
    loadEntry: jest.fn(),
    persistEntry: jest.fn(),
    deleteEntry: jest.fn(),
    showDelete: true,
    fields: fromJS([]),
    slug: 'slug',
    newEntry: true,
    updateUnpublishedEntryStatus: jest.fn(),
    publishUnpublishedEntry: jest.fn(),
    deleteUnpublishedEntry: jest.fn(),
    logoutUser: jest.fn(),
    loadEntries: jest.fn(),
    deployPreview: fromJS({}),
    loadDeployPreview: jest.fn(),
    user: fromJS({}),
    t: jest.fn(key => key),
    localBackup: fromJS({}),
    retrieveLocalBackup: jest.fn(),
    persistLocalBackup: jest.fn(),
    location: { search: '?title=title' },
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render loader when entryDraft is null', () => {
    // suppress prop type error
    jest.spyOn(console, 'error').mockImplementation(() => {});
    const { asFragment } = render(<Editor {...props} entryDraft={null} />);
    expect(asFragment()).toMatchSnapshot();
    // No exact call count: Editor checks its propTypes itself because React 19
    // no longer does, and React 18 still does too, so there it is logged twice.
    expect(console.error).toHaveBeenCalledWith(
      expect.stringContaining(
        'Warning: Failed prop type: Required prop `entryDraft` was not specified in `Editor`.',
      ),
    );
  });

  it('should render loader when entryDraft entry is undefined', () => {
    const { asFragment } = render(<Editor {...props} entryDraft={fromJS({})} />);
    expect(asFragment()).toMatchSnapshot();
  });

  it('should render loader when entry is fetching', () => {
    const { asFragment } = render(
      <Editor {...props} entryDraft={fromJS({ entry: {} })} entry={fromJS({ isFetching: true })} />,
    );
    expect(asFragment()).toMatchSnapshot();
  });

  it('should render editor interface when entry is not fetching', () => {
    const { asFragment } = render(
      <Editor
        {...props}
        entryDraft={fromJS({ entry: { slug: 'slug' } })}
        entry={fromJS({ isFetching: false })}
      />,
    );
    expect(asFragment()).toMatchSnapshot();
  });

  it('should call retrieveLocalBackup on mount', () => {
    render(
      <Editor
        {...props}
        entryDraft={fromJS({ entry: { slug: 'slug' } })}
        entry={fromJS({ isFetching: false })}
      />,
    );

    expect(props.retrieveLocalBackup).toHaveBeenCalledTimes(1);
    expect(props.retrieveLocalBackup).toHaveBeenCalledWith(props.collection, props.slug);
  });

  it('should create new draft on new entry when mounting', () => {
    render(
      <Editor
        {...props}
        entryDraft={fromJS({ entry: { slug: 'slug' } })}
        entry={fromJS({ isFetching: false })}
        newEntry={true}
      />,
    );

    expect(props.createEmptyDraft).toHaveBeenCalledTimes(1);
    expect(props.createEmptyDraft).toHaveBeenCalledWith(props.collection, '?title=title');
    expect(props.loadEntry).toHaveBeenCalledTimes(0);
  });

  it('should load entry on existing entry when mounting', () => {
    render(
      <Editor
        {...props}
        entryDraft={fromJS({ entry: { slug: 'slug' } })}
        entry={fromJS({ isFetching: false })}
        newEntry={false}
      />,
    );

    expect(props.createEmptyDraft).toHaveBeenCalledTimes(0);
    expect(props.loadEntry).toHaveBeenCalledTimes(1);
    expect(props.loadEntry).toHaveBeenCalledWith(props.collection, 'slug');
  });

  it('should load entries when entries are not loaded when mounting', () => {
    render(
      <Editor
        {...props}
        entryDraft={fromJS({ entry: { slug: 'slug' } })}
        entry={fromJS({ isFetching: false })}
        collectionEntriesLoaded={false}
      />,
    );

    expect(props.loadEntries).toHaveBeenCalledTimes(1);
    expect(props.loadEntries).toHaveBeenCalledWith(props.collection);
  });

  it('should not load entries when entries are loaded when mounting', () => {
    render(
      <Editor
        {...props}
        entryDraft={fromJS({ entry: { slug: 'slug' } })}
        entry={fromJS({ isFetching: false })}
        collectionEntriesLoaded={true}
      />,
    );

    expect(props.loadEntries).toHaveBeenCalledTimes(0);
  });

  it('should flush debounce createBackup, discard draft and remove exit blocker on umount', () => {
    window.removeEventListener = jest.fn();
    const debounce = require('lodash/debounce');

    const flush = debounce({}).flush;
    const { unmount } = render(
      <Editor
        {...props}
        entryDraft={fromJS({ entry: { slug: 'slug' }, hasChanged: true })}
        entry={fromJS({ isFetching: false })}
      />,
    );

    jest.clearAllMocks();
    unmount();

    expect(flush).toHaveBeenCalledTimes(1);
    expect(props.discardDraft).toHaveBeenCalledTimes(1);
    expect(window.removeEventListener).toHaveBeenCalledWith('beforeunload', expect.any(Function));

    const callback = window.removeEventListener.mock.calls.find(
      call => call[0] === 'beforeunload',
    )[1];

    const event = {};
    callback(event);
    expect(event).toEqual({ returnValue: 'editor.editor.onLeavePage' });
  });

  it('should persist backup when changed', () => {
    const { rerender } = render(
      <Editor
        {...props}
        entryDraft={fromJS({ entry: {} })}
        entry={fromJS({ isFetching: false })}
      />,
    );

    jest.clearAllMocks();
    rerender(
      <Editor
        {...props}
        entryDraft={fromJS({ entry: { mediaFiles: [{ id: '1' }] } })}
        entry={fromJS({ isFetching: false, data: {} })}
        hasChanged={true}
      />,
    );

    expect(props.persistLocalBackup).toHaveBeenCalledTimes(1);
    expect(props.persistLocalBackup).toHaveBeenCalledWith(
      fromJS({ mediaFiles: [{ id: '1' }] }),
      props.collection,
    );
  });

  describe('when the address moves to a new entry', () => {
    const newEntryProps = { ...props, newEntry: true, slug: undefined, entry: null };
    const savedDraft = fromJS({ entry: { collection: 'posts', slug: 'saved', data: {} } });

    // Resolves like the real action: the address has moved, but React has not rendered it yet.
    async function saveAndCreateNew(editor, location, opts) {
      props.persistEntry.mockResolvedValueOnce();
      navigateToNewEntry.mockImplementationOnce(() => {
        history.location = location;
      });
      await editor.current.handlePersistEntry({ createNew: true, ...opts });
    }

    it.each([
      ['create new', {}],
      ['duplicate', { duplicate: true }],
    ])('creates one empty draft after saving a new entry with "%s"', async (_, opts) => {
      const editor = createRef();
      const location = { ...props.location };
      const newProps = { ...newEntryProps, deleteLocalBackup: jest.fn(), entryDraft: savedDraft };
      const { rerender } = render(<Editor {...newProps} ref={editor} />);
      jest.clearAllMocks();

      await saveAndCreateNew(editor, location, opts);
      rerender(<Editor {...newProps} ref={editor} location={location} />);
      rerender(<Editor {...newProps} ref={editor} location={location} hasChanged={true} />);

      expect(props.createEmptyDraft).toHaveBeenCalledTimes(1);
      expect(props.createEmptyDraft).toHaveBeenCalledWith(props.collection, '?title=title');
      expect(props.createDraftDuplicateFromEntry).toHaveBeenCalledTimes(opts.duplicate ? 1 : 0);
    });

    it('keeps the draft when the address moves again after "create new"', async () => {
      const editor = createRef();
      const location = { ...props.location };
      const newProps = { ...newEntryProps, deleteLocalBackup: jest.fn(), entryDraft: savedDraft };
      const { rerender } = render(<Editor {...newProps} ref={editor} />);
      await saveAndCreateNew(editor, location);
      rerender(<Editor {...newProps} ref={editor} location={location} />);
      jest.clearAllMocks();

      rerender(<Editor {...newProps} ref={editor} location={{ ...props.location }} />);

      expect(props.createEmptyDraft).not.toHaveBeenCalled();
    });

    it('creates one empty draft when it comes from an existing entry', () => {
      const { rerender } = render(
        <Editor
          {...props}
          newEntry={false}
          slug="saved"
          entry={fromJS({ isFetching: false, data: {} })}
          entryDraft={savedDraft}
        />,
      );
      jest.clearAllMocks();

      rerender(
        <Editor {...newEntryProps} entryDraft={savedDraft} location={{ ...props.location }} />,
      );

      expect(props.createEmptyDraft).toHaveBeenCalledTimes(1);
    });
  });

  describe('when the address moves to another entry', () => {
    function entryProps(slug) {
      return { ...props, newEntry: false, slug, entry: fromJS({ isFetching: false, data: {} }) };
    }

    function draftOf(collection, slug) {
      return fromJS({ entry: { collection, slug, data: {} } });
    }

    it('loads the entry in the address when the draft holds the previous one', () => {
      const { rerender } = render(
        <Editor {...entryProps('first')} entryDraft={draftOf('posts', 'first')} />,
      );
      jest.clearAllMocks();

      rerender(
        <Editor
          {...entryProps('second')}
          entryDraft={draftOf('posts', 'first')}
          hasChanged={true}
        />,
      );

      expect(props.discardDraft).toHaveBeenCalledTimes(1);
      expect(props.retrieveLocalBackup).toHaveBeenCalledWith(props.collection, 'second');
      expect(props.loadEntry).toHaveBeenCalledWith(props.collection, 'second');
      // The previous entry's draft must not be backed up under the new address.
      expect(props.persistLocalBackup).not.toHaveBeenCalled();
    });

    it('loads the entry when the address moves to another collection', () => {
      const pages = fromJS({ name: 'pages' });
      const { rerender } = render(
        <Editor {...entryProps('example')} entryDraft={draftOf('posts', 'example')} />,
      );
      jest.clearAllMocks();

      rerender(
        <Editor
          {...entryProps('about')}
          collection={pages}
          entryDraft={draftOf('posts', 'example')}
        />,
      );

      expect(props.loadEntry).toHaveBeenCalledWith(pages, 'about');
    });

    it('keeps the draft after a redirect that already loaded the entry', () => {
      const { rerender } = render(
        <Editor {...entryProps('old-slug')} entryDraft={draftOf('posts', 'old-slug')} />,
      );
      jest.clearAllMocks();

      rerender(<Editor {...entryProps('new-slug')} entryDraft={draftOf('posts', 'new-slug')} />);

      expect(props.discardDraft).not.toHaveBeenCalled();
      expect(props.loadEntry).not.toHaveBeenCalled();
    });
  });
});
