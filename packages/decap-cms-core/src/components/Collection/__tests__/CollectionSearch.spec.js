import { createEvent, fireEvent, render, screen } from '@testing-library/react';
import { fromJS } from 'immutable';

import CollectionSearch from '../CollectionSearch';

jest.mock('react-polyglot', () => ({
  translate: () => Component => {
    function Translated(props) {
      return <Component {...props} t={key => key} />;
    }
    return Translated;
  },
}));

function renderSearch() {
  const onSubmit = jest.fn();
  render(
    <CollectionSearch
      collections={fromJS({ posts: { name: 'posts', label: 'Posts' } })}
      searchTerm=""
      onSubmit={onSubmit}
    />,
  );
  const input = screen.getByRole('textbox');
  fireEvent.click(input);
  fireEvent.change(input, { target: { value: '한글' } });
  return { input, onSubmit };
}

describe('CollectionSearch', () => {
  it('searches on Enter', () => {
    const { input, onSubmit } = renderSearch();

    fireEvent.keyDown(input, { key: 'Enter' });

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith('한글');
  });

  it('closes the suggestions on Escape', () => {
    const { input } = renderSearch();
    expect(screen.getByText('Posts')).toBeInTheDocument();

    fireEvent.keyDown(input, { key: 'Escape' });

    expect(screen.queryByText('Posts')).not.toBeInTheDocument();
  });

  // Safari sends the keydown that ends a composition after compositionend, so
  // isComposing is already false there and only keyCode 229 gives it away.
  describe.each([
    ['isComposing', { isComposing: true }],
    ['keyCode 229', { keyCode: 229 }],
  ])('while an IME is composing (%s)', (_, composing) => {
    it('does not search on Enter', () => {
      const { input, onSubmit } = renderSearch();

      fireEvent.keyDown(input, { key: 'Enter', ...composing });

      expect(onSubmit).not.toHaveBeenCalled();
    });

    it('keeps the suggestions open on Escape', () => {
      const { input } = renderSearch();

      fireEvent.keyDown(input, { key: 'Escape', ...composing });

      expect(screen.getByText('Posts')).toBeInTheDocument();
    });

    it('leaves the arrow keys to the IME', () => {
      const { input } = renderSearch();
      const arrowDown = createEvent.keyDown(input, { key: 'ArrowDown', ...composing });

      fireEvent(input, arrowDown);

      expect(arrowDown.defaultPrevented).toBe(false);
    });
  });
});
