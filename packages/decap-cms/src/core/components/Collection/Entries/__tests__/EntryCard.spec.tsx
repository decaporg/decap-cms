import { render, screen } from '@testing-library/react';
import React from 'react';
import { Provider } from 'react-redux';
import { applyMiddleware, legacy_createStore as createStore } from 'redux';
import { thunk } from 'redux-thunk';
import { describe, expect, it } from 'vitest';

import EntryCard, { cssUrl } from '@/core/components/Collection/Entries/EntryCard';
import { VIEW_STYLE_GRID, VIEW_STYLE_LIST } from '@/core/constants/collectionViews';
import { I18n } from '@/core/i18n';
import { RouterProvider } from '@/core/routing/context';
import { createDefaultRouter } from '@/core/routing/defaultRouter';

import type { CmsCollectionState, CmsEntry } from '@/lib/util/index';

function renderCard(image: unknown, viewStyle: string = VIEW_STYLE_GRID) {
  const collection = {
    name: 'posts',
    label: 'Posts',
    type: 'folder_based_collection',
    folder: 'content/posts',
    fields: [
      { name: 'title', widget: 'string' },
      { name: 'image', widget: 'image' },
    ],
  } as unknown as CmsCollectionState;
  const entry = {
    slug: 'hello',
    path: 'content/posts/hello.md',
    data: { title: 'Hello', image },
  } as unknown as CmsEntry;
  const store = createStore(
    (state: unknown = { medias: {}, config: { media_folder: 'static/media', public_folder: '/media' } }) => state,
    applyMiddleware(thunk),
  );
  return render(
    <Provider store={store}>
      <I18n locale="en" messages={{}}>
        <RouterProvider router={createDefaultRouter()}>
          <EntryCard
            entry={entry}
            collection={collection}
            inferredFields={{ titleField: 'title', imageField: 'image' }}
            viewStyle={viewStyle}
          />
        </RouterProvider>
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

// jsdom's CSS parser rejects many valid url() values, so these check the string
// handed to the browser rather than how jsdom parses it.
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
    const { container } = renderCard('https://example.com/x);position:fixed;z-index:99999');
    expect(container.querySelector('.CardImage')).toBeInTheDocument();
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
    const { container } = renderCard(['a.png', 'b.png']);
    expect(screen.getByText('Hello')).toBeInTheDocument();
    expect(container.querySelector('.CardImage')).toBeNull();
  });
});
