import { render, screen } from '@testing-library/react';
import { fromJS } from 'immutable';
import configureStore from 'redux-mock-store';
import thunk from 'redux-thunk';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { I18n } from 'react-polyglot';

import EntryCard, { cssUrl } from '../EntryCard';
import { VIEW_STYLE_GRID, VIEW_STYLE_LIST } from '../../../../constants/collectionViews';

const mockStore = configureStore([thunk]);

const collection = fromJS({
  name: 'posts',
  label: 'Posts',
  folder: 'content/posts',
  fields: [
    { name: 'title', widget: 'string' },
    { name: 'image', widget: 'image' },
  ],
});

function renderCard(image, viewStyle = VIEW_STYLE_GRID) {
  const store = mockStore({
    medias: {},
    config: fromJS({ media_folder: 'static/media', public_folder: '/media' }),
  });
  const entry = fromJS({
    slug: 'hello',
    path: 'content/posts/hello.md',
    data: { title: 'Hello', image },
  });
  return render(
    <Provider store={store}>
      <I18n locale="en" messages={{}}>
        <MemoryRouter>
          <EntryCard
            entry={entry}
            collection={collection}
            inferredFields={{ titleField: 'title', imageField: 'image' }}
            viewStyle={viewStyle}
          />
        </MemoryRouter>
      </I18n>
    </Provider>,
  );
}

function emittedCss() {
  return Array.from(document.styleSheets)
    .flatMap(sheet => Array.from(sheet.cssRules))
    .map(rule => rule.cssText)
    .join('\n');
}

// jsdom's CSS parser rejects many valid url() values, so these check the
// string handed to the browser rather than how jsdom parses it.
describe('cssUrl', () => {
  it('quotes the URL so spaces, ) and ; stay inside it', () => {
    expect(cssUrl('/media/my image.png')).toBe('url("/media/my image.png")');
    expect(cssUrl('/x);position:fixed;z-index:9')).toBe('url("/x);position:fixed;z-index:9")');
  });

  // GHSA-x5xc-5mj7-9vvw
  it('escapes the characters that could end the string', () => {
    expect(cssUrl('/x");position:fixed')).toBe('url("/x\\22 );position:fixed")');
    expect(cssUrl('/a\\b')).toBe('url("/a\\5c b")');
    expect(cssUrl('/a\nb\rc\fd')).toBe('url("/a\\a b\\d c\\c d")');
  });
});

describe('EntryCard image', () => {
  it('sets the image as an inline style, never in the generated stylesheet', () => {
    renderCard('https://example.com/x);position:fixed;z-index:99999');
    expect(screen.getByTestId('entry-card-image')).toBeInTheDocument();
    expect(emittedCss()).not.toContain('example.com');
  });

  // GHSA-9fg8-wxhv-7v3f: encodeURI threw URIError on a lone surrogate and the
  // root error boundary replaced the whole CMS.
  it.each([VIEW_STYLE_LIST, VIEW_STYLE_GRID])(
    'renders the card when the image is a lone surrogate (%s)',
    viewStyle => {
      renderCard('https://example.com/\uD800', viewStyle);
      expect(screen.getByText('Hello')).toBeInTheDocument();
    },
  );

  it('ignores an image value that is not a string', () => {
    renderCard(['a.png', 'b.png']);
    expect(screen.getByText('Hello')).toBeInTheDocument();
    expect(screen.queryByTestId('entry-card-image')).toBeNull();
  });
});
