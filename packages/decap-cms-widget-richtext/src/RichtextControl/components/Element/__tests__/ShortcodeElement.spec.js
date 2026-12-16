import { fromJS, Map } from 'immutable';
import { act, fireEvent, render } from '@testing-library/react';
import { createPlateEditor, ParagraphPlugin, Plate, PlateContent } from 'platejs/react';

import ShortcodePlugin from '../../../plugins/ShortcodePlugin';
import { EditorProvider } from '../../../editorContext';

let lastOnChange;

function EditorControl({ onChange }) {
  lastOnChange = onChange;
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
  const { container } = render(
    <EditorProvider editorControl={EditorControl} editorComponents={editorComponents}>
      <Plate editor={editor}>
        <PlateContent />
      </Plate>
    </EditorProvider>,
  );
  return { editor, container };
}

// Removes the second block by joining it into the first, so every block after
// it moves up one index while keeping its element object.
async function removeSecondBlock(editor) {
  await act(async () => {
    editor.tf.select({ anchor: editor.api.end([0]), focus: editor.api.end([1]) });
    editor.tf.deleteFragment();
  });
}

// The insertion points are the children of the outer shortcode element that
// carry no Slate attributes: one before the shortcode block, one after it.
function insertionPoints(container, index) {
  const element = container.querySelector('[data-slate-editor]').children[index];
  const children = Array.from(element.children);
  const block = children.findIndex(el => el.hasAttribute('data-slate-node'));
  function isPoint(el) {
    return !el.hasAttribute('data-slate-node');
  }
  return {
    before: children.slice(0, block).filter(isPoint),
    after: children.slice(block + 1).filter(isPoint),
  };
}

describe('ShortcodeElement', () => {
  it('does not crash when the blocks before a trailing shortcode are deleted', async () => {
    const { editor } = renderEditor([paragraph('first'), paragraph('second'), shortcode()]);

    // The shortcode moves from index 2 to 1. Slate notifies React
    // asynchronously, so it re-renders once with its stale path [2], where
    // there is no next block; only an async act flushes that render.
    await removeSecondBlock(editor);

    expect(editor.children).toEqual([paragraph('first'), shortcode()]);
  });

  it('inserts a paragraph above a shortcode that moved to the top', async () => {
    const { editor, container } = renderEditor([paragraph(''), shortcode(), paragraph('last')]);
    expect(insertionPoints(container, 1).before).toHaveLength(0);

    // Remove the empty first paragraph, so the shortcode moves to index 0.
    await act(async () => {
      editor.tf.removeNodes({ at: [0] });
    });
    const { before } = insertionPoints(container, 0);
    expect(before).toHaveLength(1);

    await act(async () => {
      fireEvent.click(before[0]);
    });

    expect(editor.children).toEqual([paragraph(''), shortcode(), paragraph('last')]);
  });

  it('writes field changes to the shortcode after it moves', async () => {
    const { editor } = renderEditor([
      paragraph('first'),
      paragraph('second'),
      shortcode(),
      paragraph('last'),
    ]);

    await removeSecondBlock(editor);
    await act(async () => {
      lastOnChange('id', fromJS({ id: 'changed' }), {});
    });

    expect(editor.children[1].data.shortcodeData).toEqual({ id: 'changed' });
    expect(editor.children[2]).toEqual(paragraph('last'));
  });
});
