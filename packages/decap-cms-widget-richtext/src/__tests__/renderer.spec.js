import { render, screen } from '@testing-library/react';
import padStart from 'lodash/padStart';
import { fromJS, Map } from 'immutable';

import image from '../../../decap-cms-editor-component-image/src';
import RichtextPreview from '../RichtextPreview';
import { markdownToHtml } from '../serializers';

describe('RichtextPreview Preview renderer', () => {
  describe('RichtextPreview rendering', () => {
    describe('General', () => {
      it('should render markdown', async () => {
        const value = `
# H1

Text with **bold** & _em_ elements

## H2

* ul item 1
* ul item 2

### H3

1. ol item 1
1. ol item 2
1. ol item 3

#### H4

[link title](http://google.com)

##### H5

![alt text](https://pbs.twimg.com/profile_images/678903331176214528/TQTdqGwD.jpg)

###### H6

![](https://pbs.twimg.com/profile_images/678903331176214528/TQTdqGwD.jpg)
`;
        const html = await markdownToHtml(value);

        const { container } = render(
          <RichtextPreview value={html} getAsset={jest.fn()} resolveWidget={jest.fn()} />,
        );
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('H1');
        expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('H2');
        expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent('H3');
        expect(screen.getByRole('heading', { level: 4 })).toHaveTextContent('H4');
        expect(screen.getByRole('heading', { level: 5 })).toHaveTextContent('H5');
        expect(screen.getByRole('heading', { level: 6 })).toHaveTextContent('H6');
        expect(container).toHaveTextContent('Text with bold & em elements');
        expect(screen.getByRole('link', { name: 'link title' })).toHaveAttribute(
          'href',
          'http://google.com',
        );
        expect(screen.getAllByRole('img').length).toBe(2);
      });
    });

    describe('Headings', () => {
      for (const heading of [...Array(6).keys()]) {
        it(`should render Heading ${heading + 1}`, async () => {
          const value = padStart(' Title', heading + 7, '#');
          const html = await markdownToHtml(value);

          render(<RichtextPreview value={html} getAsset={jest.fn()} resolveWidget={jest.fn()} />);
          expect(screen.getByRole('heading', { level: heading + 1 })).toHaveTextContent('Title');
        });
      }
    });

    describe('Lists', () => {
      it('should render lists', async () => {
        const value = `
1. ol item 1
1. ol item 2
    * Sublist 1
    * Sublist 2
    * Sublist 3
        1. Sub-Sublist 1
        1. Sub-Sublist 2
        1. Sub-Sublist 3
1. ol item 3
`;
        const html = await markdownToHtml(value);

        const { container } = render(
          <RichtextPreview value={html} getAsset={jest.fn()} resolveWidget={jest.fn()} />,
        );
        // Check for ordered and unordered lists
        expect(container.querySelectorAll('ol').length).toBeGreaterThan(0);
        expect(container.querySelectorAll('ul').length).toBeGreaterThan(0);
        expect(screen.getByText('ol item 1')).toBeInTheDocument();
        expect(screen.getByText('Sublist 1')).toBeInTheDocument();
        expect(screen.getByText('Sub-Sublist 1')).toBeInTheDocument();
      });

      it('should render block images inside list items', () => {
        const value = `1. First step.
2. Last step.

   ![Screenshot](/img/screenshot.png)`;
        const editorComponents = Map({
          image: { ...image, fields: fromJS(image.fields) },
        });
        const getAsset = jest.fn(asset => asset);
        const { container } = render(
          <RichtextPreview
            value={value}
            getAsset={getAsset}
            resolveWidget={jest.fn()}
            getEditorComponents={() => editorComponents}
          />,
        );

        expect(container.querySelectorAll('ol > li').length).toBe(2);
        expect(container.querySelector('ol > li img')).toHaveAttribute(
          'src',
          '/img/screenshot.png',
        );
        expect(container.querySelector('ol > li img')).toHaveAttribute('alt', 'Screenshot');
      });
    });

    describe('Tables', () => {
      it('should render the cells after a backtick without a closing one', () => {
        const value = '| h1 | h2 |\n|---|---|\n| x ` y | z |';

        render(<RichtextPreview value={value} getAsset={jest.fn()} resolveWidget={jest.fn()} />);
        expect(screen.getAllByRole('cell').map(cell => cell.textContent)).toEqual(['x ` y', 'z']);
      });
    });

    describe('Links', () => {
      it('should render links', async () => {
        const value = `
I get 10 times more traffic from [Google] than from [Yahoo] or [MSN].

  [Google]: http://google.com/        "Google"
  [Yahoo]: http://search.yahoo.com/  "Yahoo Search"
  [MSN]: http://search.msn.com/    "MSN Search"
`;
        const html = await markdownToHtml(value);

        render(<RichtextPreview value={html} getAsset={jest.fn()} resolveWidget={jest.fn()} />);
        expect(screen.getByRole('link', { name: 'Google' })).toHaveAttribute(
          'href',
          'http://google.com/',
        );
        expect(screen.getByRole('link', { name: 'Yahoo' })).toHaveAttribute(
          'href',
          'http://search.yahoo.com/',
        );
        expect(screen.getByRole('link', { name: 'MSN' })).toHaveAttribute(
          'href',
          'http://search.msn.com/',
        );
      });
    });

    describe('Code', () => {
      it('should render code', async () => {
        const value = 'Use the `printf()` function.';
        const html = await markdownToHtml(value);

        const { container } = render(
          <RichtextPreview value={html} getAsset={jest.fn()} resolveWidget={jest.fn()} />,
        );
        expect(container.querySelector('code')).toHaveTextContent('printf()');
      });

      it('should render code 2', async () => {
        const value = '``There is a literal backtick (`) here.``';
        const html = await markdownToHtml(value);

        const { container } = render(
          <RichtextPreview value={html} getAsset={jest.fn()} resolveWidget={jest.fn()} />,
        );
        expect(container.querySelector('code')).toHaveTextContent(
          'There is a literal backtick (`) here.',
        );
      });
    });

    describe('HTML', () => {
      it('should render HTML as is when using Markdown', async () => {
        const value = `
# Title

<form action="test">
  <label for="input">
    <input type="checkbox" checked="checked" id="input"/> My label
  </label>
  <dl class="test-class another-class" style="width: 100%">
      <dt data-attr="test">Test HTML content</dt>
      <dt>Testing HTML in Markdown</dt>
  </dl>
</form>

<h1 style="display: block; border: 10px solid #f00; width: 100%">Test</h1>
`;
        const html = await markdownToHtml(value);

        const { container } = render(
          <RichtextPreview value={html} getAsset={jest.fn()} resolveWidget={jest.fn()} />,
        );
        expect(container.querySelector('form')).toBeInTheDocument();
        expect(container.querySelector('dl')).toBeInTheDocument();
        expect(container.querySelector('h1[style]')).toHaveTextContent('Test');
      });
    });
  });

  describe('HTML rendering', () => {
    it('should render HTML', async () => {
      const value = '<p>Paragraph with <em>inline</em> element</p>';
      const html = await markdownToHtml(value);

      const { container } = render(
        <RichtextPreview value={html} getAsset={jest.fn()} resolveWidget={jest.fn()} />,
      );
      expect(container.querySelector('p')).toHaveTextContent('Paragraph with inline element');
      expect(container.querySelector('em')).toHaveTextContent('inline');
    });
  });

  describe('HTML sanitization', () => {
    it('should sanitize HTML', () => {
      const value = `<img src="foobar.png" onerror="alert('hello')">`;
      const field = Map({ sanitize_preview: true });

      const { container } = render(
        <RichtextPreview
          value={value}
          getAsset={jest.fn()}
          resolveWidget={jest.fn()}
          field={field}
        />,
      );
      const img = container.querySelector('img');
      expect(img).toHaveAttribute('src', 'foobar.png');
      expect(img).not.toHaveAttribute('onerror');
    });

    it('should sanitize dangerous link protocols', () => {
      const value = '<a href="javascript:alert(1)">click</a>';

      const { container } = render(
        <RichtextPreview value={value} getAsset={jest.fn()} resolveWidget={jest.fn()} />,
      );
      const link = container.querySelector('a');
      expect(link).not.toHaveAttribute('href');
    });

    it('should preserve same-origin blob: URLs used for not-yet-committed asset previews', () => {
      // Editors preview a selected-but-not-yet-committed image via URL.createObjectURL(),
      // which produces a blob: URL - DOMPurify's default ALLOWED_URI_REGEXP doesn't include
      // that scheme, so it silently stripped `src` here once sanitize_preview defaulted to
      // true, even though the image itself is entirely local and safe. A real
      // URL.createObjectURL() call always embeds the current document's own origin, so the
      // fixture must too - a cross-origin value isn't something this exception should (or, per
      // the test below, does) preserve.
      const blobUrl = `blob:${window.location.origin}/1234-5678-90ab`;
      const value = `<img src="${blobUrl}">`;
      const field = Map({ sanitize_preview: true });

      const { container } = render(
        <RichtextPreview
          value={value}
          getAsset={jest.fn()}
          resolveWidget={jest.fn()}
          field={field}
        />,
      );
      const img = container.querySelector('img');
      expect(img).toHaveAttribute('src', blobUrl);
    });

    it('should NOT preserve blob: URLs on non-<img> attributes', () => {
      // The blob: exception above must be scoped to <img src>. Widening DOMPurify's global
      // ALLOWED_URI_REGEXP instead of using a node-scoped hook would let blob: through on any
      // URI-bearing attribute - including <a href> and <form action>, both of which could be
      // used to smuggle attacker-controlled blob content (see PR review discussion). Uses a
      // same-origin blob: URL so this test isolates the tag/attribute scoping specifically,
      // independent of the separate cross-origin check below.
      const blobUrl = `blob:${window.location.origin}/should-be-stripped`;
      const value = [`<a href="${blobUrl}">click</a>`, `<form action="${blobUrl}"></form>`].join(
        '',
      );
      const field = Map({ sanitize_preview: true });

      const { container } = render(
        <RichtextPreview
          value={value}
          getAsset={jest.fn()}
          resolveWidget={jest.fn()}
          field={field}
        />,
      );
      expect(container.querySelector('a')).not.toHaveAttribute('href');
      expect(container.querySelector('form')).not.toHaveAttribute('action');
    });

    it('should NOT preserve a cross-origin blob: URL even on <img src>', () => {
      // A blob: URL embeds the origin that created it and a browser already refuses to
      // dereference one from a different origin, but the sanitizer should reject it outright
      // rather than pass through a value that could not be one of this CMS instance's own
      // asset previews.
      const value = '<img src="blob:https://attacker.example/1234-5678-90ab">';
      const field = Map({ sanitize_preview: true });

      const { container } = render(
        <RichtextPreview
          value={value}
          getAsset={jest.fn()}
          resolveWidget={jest.fn()}
          field={field}
        />,
      );
      expect(container.querySelector('img')).not.toHaveAttribute('src');
    });

    it('should not sanitize HTML', () => {
      const value = `<img src="foobar.png" onerror="alert('hello')">`;
      const field = Map({ sanitize_preview: false });

      const { container } = render(
        <RichtextPreview
          value={value}
          getAsset={jest.fn()}
          resolveWidget={jest.fn()}
          field={field}
        />,
      );
      const img = container.querySelector('img');
      expect(img).toHaveAttribute('src', 'foobar.png');
      expect(img).toHaveAttribute('onerror', "alert('hello')");
    });
  });
});
