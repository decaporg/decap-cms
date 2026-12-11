import { Map } from 'immutable';
import { act, render } from '@testing-library/react';
import { createPlateEditor, ParagraphPlugin, Plate, PlateContent } from 'platejs/react';

import ShortcodePlugin from '../../../plugins/ShortcodePlugin';
import { EditorProvider } from '../../../editorContext';

function EditorControl() {
  return <div />;
}

const editorComponents = Map({
  note: { id: 'note', label: 'Note', fields: [] },
});

function paragraph(text) {
  return { type: ParagraphPlugin.key, children: [{ text }] };
}

function shortcode() {
  return {
    type: 'shortcode',
    data: { shortcode: 'note', shortcodeData: { id: 'note' } },
    children: [{ text: '' }],
  };
}

function renderEditor(value) {
  const editor = createPlateEditor({ plugins: [ParagraphPlugin, ShortcodePlugin], value });
  render(
    <EditorProvider editorControl={EditorControl} editorComponents={editorComponents}>
      <Plate editor={editor}>
        <PlateContent />
      </Plate>
    </EditorProvider>,
  );
  return editor;
}

describe('ShortcodeElement', () => {
  it('does not crash when the blocks before a trailing shortcode are deleted', async () => {
    const editor = renderEditor([paragraph('first'), paragraph('second'), shortcode()]);

    // The shortcode moves from index 2 to 1. Slate notifies React
    // asynchronously, so it re-renders once with its stale path [2], where
    // there is no next block; only an async act flushes that render.
    await act(async () => {
      editor.tf.select({ anchor: { path: [1, 0], offset: 0 }, focus: editor.api.end([]) });
      editor.tf.deleteFragment();
    });

    expect(editor.children).toEqual([paragraph('first'), shortcode()]);
  });
});
