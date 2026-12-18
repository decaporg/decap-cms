/* eslint-disable import/order -- vi.mock calls must precede imports that depend on them */
import { act, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type * as PlateReact from 'platejs/react';
import type { PlateEditor } from 'platejs/react';

// The toolbar plays no part here, and its emotion component selectors need a
// compiler transform the tests run without.
vi.mock('../components/Toolbar/index', () => ({ default: () => null }));

let editor: PlateEditor;
vi.mock('platejs/react', async importOriginal => {
  const plate = await importOriginal<typeof PlateReact>();
  return {
    ...plate,
    usePlateEditor: ((...args: Parameters<typeof plate.usePlateEditor>) => {
      editor = plate.usePlateEditor(...args) as PlateEditor;
      return editor;
    }) as typeof plate.usePlateEditor,
  };
});

import VisualEditor from '@/widgets/richtext/RichtextControl/VisualEditor';

function renderEditor(value: string) {
  const onChange = vi.fn();
  render(
    <VisualEditor
      t={key => key}
      field={{ name: 'body', widget: 'richtext' } as never}
      className=""
      value={value}
      onMode={() => {}}
      isShowModeToggle={false}
      onChange={onChange}
      editorComponents={new Map()}
    />,
  );
  return onChange;
}

describe('VisualEditor changes', () => {
  // Serializing writes `__bold__` as `**bold**`, so reporting an unchanged
  // document marked the entry as changed as soon as the editor was clicked.
  it('reports nothing when only the selection moves', async () => {
    const onChange = renderEditor('__bold__ and _it_\n');

    await act(async () => {
      editor.tf.select(editor.api.start([])!);
    });

    expect(editor.selection).not.toBeNull();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('reports an edit', async () => {
    const onChange = renderEditor('__bold__ and _it_ end\n');

    await act(async () => {
      editor.tf.select(editor.api.end([])!);
      editor.tf.insertText('!');
    });

    expect(onChange).toHaveBeenLastCalledWith('**bold** and *it* end!');
  });
});
