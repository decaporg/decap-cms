import { useEffect } from 'react';

/**
 * Whether `active` is a text field inside a void block of this very editor, and
 * not of a rich text editor nested in one.
 */
export function isFieldInVoid(active: Element | null, editorNode: Element | null | undefined) {
  return (active instanceof HTMLTextAreaElement || active instanceof HTMLInputElement)
    && !!active.closest('[contenteditable="false"]')
    && active.closest('[data-slate-editor]') === editorNode;
}

/**
 * Keeps `selectionchange` events from Slate while a text field inside a custom
 * block has focus. slate-react 0.145 and up puts its own selection back when the
 * caret sits outside Slate's text, which moves the document selection onto the
 * block. Older Chromium then resets the field's caret to the start, so what is
 * typed comes out reversed or is dropped (decaporg #8047).
 *
 * CodeMirror edits in a contenteditable, not a field. It needs these events
 * itself, and Slate leaves its caret alone.
 */
export function useFieldSelectionGuard(getEditorNode: () => Element | null | undefined) {
  useEffect(() => {
    function guard(event: Event) {
      if (isFieldInVoid(document.activeElement, getEditorNode())) event.stopImmediatePropagation();
    }
    // Capturing on `window` runs before Slate's listener on `document`.
    window.addEventListener('selectionchange', guard, true);
    return () => window.removeEventListener('selectionchange', guard, true);
  }, [getEditorNode]);
}
