import { act, fireEvent, render, screen } from '@testing-library/react';

import MediaLibrary from '../MediaLibrary';

jest.mock('react-redux', () => ({ connect: () => Component => Component }));
jest.mock('react-polyglot', () => ({
  translate: () => Component => {
    function Translated(props) {
      return <Component {...props} t={key => key} />;
    }
    return Translated;
  },
}));
jest.mock('../../../actions/mediaLibrary', () => ({}));
jest.mock('../../../reducers/mediaLibrary', () => ({}));
jest.mock('../MediaLibraryModal', () => ({
  __esModule: true,
  fileShape: {},
  default: ({ query, handleSearchChange, handleSearchKeyDown, setScrollContainerRef }) => (
    <div ref={setScrollContainerRef}>
      <input value={query} onChange={handleSearchChange} onKeyDown={handleSearchKeyDown} />
    </div>
  ),
}));

async function pressEnter(composing) {
  const loadMedia = jest.fn(() => Promise.resolve());
  render(
    <MediaLibrary
      isVisible
      dynamicSearch
      loadMedia={loadMedia}
      persistMedia={jest.fn()}
      deleteMedia={jest.fn()}
      insertMedia={jest.fn()}
      closeMediaLibrary={jest.fn()}
    />,
  );
  // The library loads its files once on mount.
  loadMedia.mockClear();

  const input = screen.getByRole('textbox');
  fireEvent.change(input, { target: { value: '한글' } });
  await act(async () => {
    fireEvent.keyDown(input, { key: 'Enter', ...composing });
  });
  return loadMedia;
}

describe('MediaLibrary dynamic search', () => {
  it('searches on Enter', async () => {
    const loadMedia = await pressEnter();

    expect(loadMedia).toHaveBeenCalledTimes(1);
    expect(loadMedia).toHaveBeenCalledWith({ query: '한글', privateUpload: undefined });
  });

  it.each([
    ['isComposing', { isComposing: true }],
    ['keyCode 229', { keyCode: 229 }],
  ])('does not search on the Enter an IME is using (%s)', async (_, composing) => {
    const loadMedia = await pressEnter(composing);

    expect(loadMedia).not.toHaveBeenCalled();
  });
});
