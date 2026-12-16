import { render } from '@testing-library/react';
import React, { useCallback, useRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useFieldSelectionGuard } from '@/widgets/richtext/RichtextControl/useFieldSelectionGuard';

function Editor({ children }: { children?: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useFieldSelectionGuard(useCallback(() => ref.current, []));
  return <div data-slate-editor ref={ref} tabIndex={-1} data-testid="editor">{children}</div>;
}

/** Whether Slate's listener, which sits on `document`, gets the event. */
function slateHearsSelectionChange() {
  const listener = vi.fn();
  document.addEventListener('selectionchange', listener);
  document.dispatchEvent(new Event('selectionchange'));
  document.removeEventListener('selectionchange', listener);
  return listener.mock.calls.length > 0;
}

describe('useFieldSelectionGuard', () => {
  afterEach(() => (document.activeElement as HTMLElement | null)?.blur());

  it.each(['input', 'textarea'])('keeps the event from Slate while a %s in a custom block has focus', tag => {
    const { getByTestId } = render(
      <Editor>
        <div contentEditable={false}>{React.createElement(tag, { 'data-testid': 'field' })}</div>
      </Editor>,
    );
    getByTestId('field').focus();
    expect(slateHearsSelectionChange()).toBe(false);
  });

  it('lets it through for the editor itself and for a code editor, which needs it', () => {
    const { getByTestId } = render(
      <Editor>
        <div contentEditable={false}>
          <div tabIndex={-1} data-testid="code-editor" />
        </div>
      </Editor>,
    );
    getByTestId('editor').focus();
    expect(slateHearsSelectionChange()).toBe(true);
    getByTestId('code-editor').focus();
    expect(slateHearsSelectionChange()).toBe(true);
  });
});
