/* eslint-disable import/order -- vi.mock calls must precede imports that depend on them */
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import React from 'react';

// The mocked pane carries the same `data-field-name` wrappers the real
// EditorControl renders, so the interface's focus behavior is testable.
// `aria-invalid` on the body field mirrors `fieldsErrors` the same way the
// real EditorControl/leaf widget controls do (DCMS-1083), so the
// focus-first-invalid-field behavior can be exercised without mounting the
// full widget stack.
vi.mock('../EditorControlPane/EditorControlPane', () => ({
  default: React.forwardRef(
    ({ fieldsErrors }: { fieldsErrors?: Record<string, unknown[]> }, ref: unknown) => {
      if (typeof ref === 'function') {
        ref({ validate: () => {}, focus: () => {}, switchToDefaultLocale: () => Promise.resolve() });
      }
      const bodyHasErrors = Boolean(fieldsErrors?.body?.length);
      return (
        <div data-testid="control-pane">
          <div data-field-name="title">
            <input data-testid="title-input" />
          </div>
          <div data-field-name="body">
            <textarea data-testid="body-input" aria-invalid={bodyHasErrors || undefined} />
          </div>
        </div>
      );
    },
  ),
}));
vi.mock('../EditorPreviewPane/EditorPreviewPane', () => ({
  default: () => <div data-testid="preview-pane" />,
}));
vi.mock('../EditorToolbar', () => ({
  default: ({ onPersist }: { onPersist?: () => void }) => (
    <div data-testid="toolbar">
      <button data-testid="save-trigger" onClick={() => onPersist?.()} />
    </div>
  ),
}));
// `EntryLockBanner` pulls in `reducers/selectors` -> `reducers/editorialWorkflow`
// -> `actions/config` -> `validateConfig`, the same unrelated `lib/i18n`-enum
// dependency the `reducers/collections` stub below works around. This test
// suite isn't exercising lock UI, so stub it out the same way rather than
// growing the `lib/i18n` mock to satisfy an unrelated import chain.
vi.mock('../EntryLockBanner', () => ({
  default: () => null,
}));
vi.mock('../../../lib/slots', () => ({
  useCmsSlots: () => ({}),
}));
// Partial: the real module is reached for `I18N_STRUCTURE` via the actions
// graph, so only the i18n readers this suite drives are overridden.
vi.mock('../../../lib/i18n', async importOriginal => ({
  ...(await importOriginal<Record<string, unknown>>()),
  hasI18n: () => false,
  getI18nInfo: () => ({ locales: [], defaultLocale: '' }),
  getPreviewEntry: (entry: unknown) => entry,
}));
// `EditorInterface` pulls this in only for `getFileFromSlug` and
// `selectEntryCollectionTitle`. The real module also drags in
// `actions/config` -> `validateConfig`, which has an unrelated static
// dependency on `lib/i18n`'s enums that the mock above doesn't satisfy —
// stub it out rather than growing that mock to match. The stub mirrors just
// enough of the real title-field lookup (DCMS-1370) for the page-title h1
// tests below.
vi.mock('../../../reducers/collections', () => ({
  getFileFromSlug: () => undefined,
  selectEntryCollectionTitle: (
    _collection: unknown,
    entry: { data?: Record<string, unknown> },
  ) => entry?.data?.title as string | undefined,
}));
// Stub the real react-split-pane@3.2.0 components with buttons that fire the
// same callback shapes (`onResizeStart(event)`, `onResizeEnd(sizes, event)`)
// so DCMS-942's resize-persistence and drag-blocker wiring can be exercised
// without mounting the library's own pointer/keyboard resize machinery.
vi.mock('react-split-pane', () => ({
  SplitPane: ({
    children,
    onResizeStart,
    onResizeEnd,
  }: {
    children: React.ReactNode,
    onResizeStart?: (event: { sizes: number[], source: string }) => void,
    onResizeEnd?: (sizes: number[], event: { sizes: number[], source: string }) => void,
  }) => (
    <div data-testid="split-pane">
      <button
        data-testid="trigger-resize-start"
        onClick={() => onResizeStart?.({ sizes: [300, 300], source: 'pointer' })}
      />
      <button
        data-testid="trigger-resize-end"
        onClick={() => onResizeEnd?.([321, 279], { sizes: [321, 279], source: 'pointer' })}
      />
      {children}
    </div>
  ),
  Pane: ({ children, className }: { children: React.ReactNode, className?: string }) => (
    <div className={className}>{children}</div>
  ),
}));

import EditorInterface from '@/core/components/Editor/EditorInterface';

import type { CmsCollectionState, CmsEntry } from '@/lib/util/index';
import type { TranslateFunction } from '@/ui/default/index';

describe('EditorInterface', () => {
  const props = {
    // `editor.preview: false` (+ i18n disabled above) keeps the render on the
    // plain `NoPreviewContainer` branch, so the test doesn't need to mount
    // react-split-pane/react-scroll-sync.
    collection: {
      type: 'other',
      editor: { preview: false },
    } as unknown as CmsCollectionState,
    entry: { slug: 'slug', isPersisting: false } as unknown as CmsEntry,
    fields: [],
    fieldsMetaData: {},
    fieldsErrors: {},
    onChange: vi.fn(),
    onValidate: vi.fn(),
    onPersist: vi.fn(),
    showDelete: true,
    onDelete: vi.fn(),
    onDeleteUnpublishedChanges: vi.fn(),
    onPublish: vi.fn(),
    unPublish: vi.fn(),
    onDuplicate: vi.fn(),
    onChangeStatus: vi.fn(),
    onLogoutClick: vi.fn(),
    loadDeployPreview: vi.fn(),
    draftKey: 'key',
    t: vi.fn((key: string) => key) as unknown as TranslateFunction,
  };

  it('renders the editor container with no top padding (DCMS-440)', () => {
    // The app-shell header this padding used to compensate for is unmounted
    // on editor routes (DCMS-431), so the container must sit flush at top: 0
    // with no reserved space above the sticky toolbar.
    //
    // jsdom doesn't resolve `getComputedStyle` against emotion's injected
    // `<style>` rules, so assert directly against the emitted CSS text for
    // this element's class instead.
    const { container } = render(<EditorInterface {...props} />);
    const editorContainer = container.firstElementChild as HTMLElement;
    expect(editorContainer).not.toBeNull();

    const emotionClass = Array.from(editorContainer.classList).find(cls => cls.startsWith('css-'));
    expect(emotionClass).toBeDefined();

    const emittedCss = Array.from(document.querySelectorAll('style[data-emotion]'))
      .map(style => style.textContent ?? '')
      .join('\n');
    const rule = emittedCss
      .split('}')
      .find(chunk => chunk.includes(`.${emotionClass}{`));

    expect(rule).toBeDefined();
    expect(rule).not.toMatch(/padding-top/);
  });

  // Renders the `editorWithPreview` split-pane branch: preview enabled, i18n
  // disabled (see `../../../lib/i18n` mock above), so `EditorContent` picks
  // `editorWithPreview` rather than `NoPreviewContainer`.
  const previewProps = {
    ...props,
    collection: {
      type: 'other',
      editor: { preview: true },
    } as unknown as CmsCollectionState,
  };

  function pointerEventsOf(el: HTMLElement) {
    const emotionClass = Array.from(el.classList).find(cls => cls.startsWith('css-'));
    expect(emotionClass).toBeDefined();
    const emittedCss = Array.from(document.querySelectorAll('style[data-emotion]'))
      .map(style => style.textContent ?? '')
      .join('\n');
    const rule = emittedCss.split('}').find(chunk => chunk.includes(`.${emotionClass}{`));
    return rule?.match(/pointer-events:([a-z]+)/)?.[1];
  }

  it('persists the split-pane position to localStorage on resize end (DCMS-942)', () => {
    localStorage.removeItem('cms.split-pane-position');
    render(<EditorInterface {...previewProps} />);

    fireEvent.click(screen.getByTestId('trigger-resize-end'));

    expect(localStorage.getItem('cms.split-pane-position')).toBe('321');
  });

  it('covers the preview during a split-pane drag and uncovers it after (DCMS-942)', () => {
    render(<EditorInterface {...previewProps} />);
    const previewPaneContainer = () => screen.getByTestId('preview-pane').parentElement as HTMLElement;

    expect(previewPaneContainer().children).toHaveLength(1);

    fireEvent.click(screen.getByTestId('trigger-resize-start'));
    expect(previewPaneContainer().children).toHaveLength(2);
    // decaporg #8090: switching the container's own pointer-events off and on
    // leaves the iframe in it ignoring the wheel until the next click.
    expect(pointerEventsOf(previewPaneContainer())).toBe('auto');

    fireEvent.click(screen.getByTestId('trigger-resize-end'));
    expect(previewPaneContainer().children).toHaveLength(1);
  });

  // No route rendering `EditorInterface` had a page-title `<h1>` at all
  // (DCMS-1370, sibling of the NotFoundPage fix DCMS-1347): the toolbar's
  // "Writing in %{collectionLabel} collection" text is a plain
  // `styled.div`, not a heading, so WCAG 2.4.6 / screen-reader `H`-key
  // navigation had nothing to land on.
  describe('page-title h1 (DCMS-1370)', () => {
    it('renders exactly one h1 with a new-entry title for a new entry', () => {
      const newEntryProps = {
        ...props,
        collection: { ...props.collection, label: 'Posts' } as unknown as CmsCollectionState,
        entry: { slug: '', data: {}, isPersisting: false } as unknown as CmsEntry,
        isNewEntry: true,
      };
      const { container } = render(<EditorInterface {...newEntryProps} />);
      const h1s = container.querySelectorAll('h1');
      expect(h1s).toHaveLength(1);
      expect(h1s[0]).toHaveTextContent('editor.editorInterface.newEntryTitle');
    });

    it('renders exactly one h1 reflecting the entry title for an existing entry', () => {
      const existingEntryProps = {
        ...props,
        collection: { ...props.collection, label: 'Posts' } as unknown as CmsCollectionState,
        entry: {
          slug: 'hello-world',
          data: { title: 'Hello World' },
          isPersisting: false,
        } as unknown as CmsEntry,
        isNewEntry: false,
      };
      const { container, getByRole } = render(<EditorInterface {...existingEntryProps} />);
      const h1s = container.querySelectorAll('h1');
      expect(h1s).toHaveLength(1);
      expect(getByRole('heading', { level: 1 })).toHaveTextContent('Hello World');
    });

    it('falls back to an "untitled" h1 when the entry has no title', () => {
      const untitledEntryProps = {
        ...props,
        collection: { ...props.collection, label: 'Posts' } as unknown as CmsCollectionState,
        entry: { slug: 'no-title', data: {}, isPersisting: false } as unknown as CmsEntry,
        isNewEntry: false,
      };
      const { container } = render(<EditorInterface {...untitledEntryProps} />);
      const h1s = container.querySelectorAll('h1');
      expect(h1s).toHaveLength(1);
      expect(h1s[0]).toHaveTextContent('editor.editorInterface.untitledEntryTitle');
    });
  });

  describe('keyboard focus management', () => {
    function nextFrame() {
      return act(() => new Promise<void>(resolve => requestAnimationFrame(() => resolve())));
    }

    it('focuses the first field on mount so Tab navigation works immediately', async () => {
      const { getByTestId } = render(<EditorInterface {...props} />);
      await nextFrame();
      expect(document.activeElement).toBe(getByTestId('title-input'));
    });

    it('restores focus to the last-focused field after a draftKey remount (save)', async () => {
      const { getByTestId, rerender } = render(<EditorInterface {...props} />);
      await nextFrame();
      const body = getByTestId('body-input');
      body.focus();
      fireEvent.focusIn(body);

      // A persist re-creates the draft under a new key, remounting the
      // keyed subtree and dropping focus on document.body.
      rerender(<EditorInterface {...props} draftKey="key-2" />);
      expect(document.activeElement).toBe(document.body);
      await nextFrame();
      expect(document.activeElement).toBe(getByTestId('body-input'));
    });

    it('does not steal focus that survived outside the editor body', async () => {
      const { getByTestId, rerender } = render(
        <>
          <button data-testid="save-button" />
          <EditorInterface {...props} />
        </>,
      );
      await nextFrame();
      const saveButton = getByTestId('save-button');
      saveButton.focus();
      rerender(
        <>
          <button data-testid="save-button" />
          <EditorInterface {...props} draftKey="key-2" />
        </>,
      );
      await nextFrame();
      expect(document.activeElement).toBe(saveButton);
    });
  });

  // WCAG 2.1 3.3.1 (Error Identification): a failed Save/Publish flags
  // invalid widgets with `aria-invalid="true"` (EditorControl / leaf widget
  // controls), but nothing moved focus there before this fix — the toast
  // only said "you've missed a required field" with no way for a
  // screen-reader user to find which one.
  describe('failed-save focus management (DCMS-1083)', () => {
    function nextFrame() {
      return act(() => new Promise<void>(resolve => requestAnimationFrame(() => resolve())));
    }

    it('focuses the first invalid field after a failed Save', async () => {
      const invalidProps = {
        ...props,
        fieldsErrors: {
          body: [{ type: 'PRESENCE', message: 'Body is required.' }],
        },
      };
      const { getByTestId } = render(<EditorInterface {...invalidProps} />);
      await nextFrame();

      fireEvent.click(getByTestId('save-trigger'));
      await nextFrame();

      expect(document.activeElement).toBe(getByTestId('body-input'));
    });

    it('does not move focus when Save succeeds with no field errors', async () => {
      const { getByTestId } = render(<EditorInterface {...props} />);
      await nextFrame();
      const saveTrigger = getByTestId('save-trigger');
      saveTrigger.focus();

      fireEvent.click(saveTrigger);
      await nextFrame();

      expect(document.activeElement).toBe(saveTrigger);
    });
  });

  // DCMS-1992: field navigator sidebar panel — lists top-level fields with
  // click-to-jump, and keeps a "current field" highlight in sync as the
  // user clicks, focuses, or scrolls. `title`/`body` here reuse the same
  // `data-field-name` wrappers the mocked `EditorControlPane` above renders.
  describe('field navigator (DCMS-1992)', () => {
    const navProps = {
      ...props,
      fields: [{ name: 'title', widget: 'string' }, { name: 'body', widget: 'markdown' }] as any,
    };
    const toggleButtonName = 'editor.editorInterface.toggleFieldNavigator';

    function nextFrame() {
      return act(() => new Promise<void>(resolve => requestAnimationFrame(() => resolve())));
    }

    afterEach(() => {
      localStorage.removeItem('cms.field-navigator-visible');
    });

    it('is hidden by default and toggles open/closed via the toolbar button', () => {
      render(<EditorInterface {...navProps} />);

      expect(screen.queryByText('title')).not.toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: toggleButtonName }));
      expect(screen.getByText('title')).toBeInTheDocument();
      expect(screen.getByText('body')).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: toggleButtonName }));
      expect(screen.queryByText('title')).not.toBeInTheDocument();
    });

    it('jumps to and marks the clicked field as current', () => {
      render(<EditorInterface {...navProps} />);
      fireEvent.click(screen.getByRole('button', { name: toggleButtonName }));

      const bodyNavItem = screen.getByText('body');
      fireEvent.click(bodyNavItem);

      expect(bodyNavItem).toHaveAttribute('aria-current', 'true');
      expect(screen.getByText('title')).not.toHaveAttribute('aria-current');
    });

    it('marks the field as current when focus moves into it (highlight-on-focus)', async () => {
      render(<EditorInterface {...navProps} />);
      fireEvent.click(screen.getByRole('button', { name: toggleButtonName }));
      await nextFrame();

      fireEvent.focusIn(screen.getByTestId('body-input'));

      expect(screen.getByText('body')).toHaveAttribute('aria-current', 'true');
      expect(screen.getByText('title')).not.toHaveAttribute('aria-current');
    });

    it('marks the field nearest the top of the pane as current on scroll (highlight-on-scroll)', async () => {
      render(<EditorInterface {...navProps} />);
      fireEvent.click(screen.getByRole('button', { name: toggleButtonName }));
      await nextFrame();

      const titleField = screen.getByTestId('title-input').closest('[data-field-name]') as HTMLElement;
      const bodyField = screen.getByTestId('body-input').closest('[data-field-name]') as HTMLElement;
      const scrollContainer = screen.getByTestId('control-pane').parentElement as HTMLElement;

      scrollContainer.getBoundingClientRect = () => ({ top: 100 }) as unknown as DOMRect;
      // Scrolled past: bottom above the pane's visible top.
      titleField.getBoundingClientRect = () => ({ top: -50, bottom: -10 }) as unknown as DOMRect;
      // Nearest below the pane's visible top.
      bodyField.getBoundingClientRect = () => ({ top: 105, bottom: 200 }) as unknown as DOMRect;

      fireEvent.scroll(scrollContainer);
      await nextFrame();

      expect(screen.getByText('body')).toHaveAttribute('aria-current', 'true');
      expect(screen.getByText('title')).not.toHaveAttribute('aria-current');
    });
  });
});
