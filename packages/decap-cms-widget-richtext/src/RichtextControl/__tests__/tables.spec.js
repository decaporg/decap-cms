import { render } from '@testing-library/react';
import { Map } from 'immutable';
import { createPlateEditor, ParagraphPlugin, Plate, PlateContent } from 'platejs/react';
import { BoldPlugin, CodePlugin, HeadingPlugin } from '@platejs/basic-nodes/react';

import { markdownToSlate, slateToMarkdown } from '../../serializers';
import BreakPlugin from '../plugins/BreakPlugin';
import ExtendedBlockquotePlugin from '../plugins/ExtendedBlockquotePlugin';
import ListPlugin from '../plugins/ListPlugin';
import ShortcodePlugin from '../plugins/ShortcodePlugin';
import { TablePlugin, TableRowPlugin, TableCellPlugin } from '../plugins/TablePlugin';
import { handlePasteHtml } from '../pasteHandler';
import {
  deleteTable,
  deleteTableColumn,
  deleteTableRow,
  insertTable,
  insertTableColumn,
  insertTableRow,
} from '../tableHandler';

const table = `
| a   | b   |
| --- | --- |
| c   | d   |
`.trim();

const otherTable = '| e   | f   |\n| --- | --- |\n| g   | h   |';
const code = '```\ncode\n```';

function toSlate(markdown) {
  return markdownToSlate(markdown, { voidCodeBlock: true, editorComponents: Map() });
}

function toMarkdown(editor) {
  return slateToMarkdown(editor.children, { voidCodeBlock: true }, Map());
}

function createEditor(markdown) {
  return createPlateEditor({
    plugins: [
      ParagraphPlugin,
      HeadingPlugin,
      BoldPlugin,
      CodePlugin,
      ExtendedBlockquotePlugin,
      ListPlugin,
      ShortcodePlugin,
      BreakPlugin,
      TablePlugin,
      TableRowPlugin,
      TableCellPlugin,
    ],
    value: toSlate(markdown),
  });
}

function findPoint(editor, text, edge) {
  const [[, path]] = editor.api.nodes({ at: [], match: node => node.text === text });
  return editor.api[edge](path);
}

function edit(markdown, [startText, endText], change) {
  const editor = createEditor(markdown);
  editor.tf.select({
    anchor: findPoint(editor, startText, endText ? 'start' : 'end'),
    focus: findPoint(editor, endText ?? startText, 'end'),
  });
  change(editor);
  return toMarkdown(editor);
}

function selectRange(editor, [startText, startOffset], [endText, endOffset]) {
  editor.tf.select({
    anchor: { ...findPoint(editor, startText, 'start'), offset: startOffset },
    focus: { ...findPoint(editor, endText, 'start'), offset: endOffset },
  });
}

function getClipboard(text) {
  return { getData: type => (type === 'text/plain' ? text : '') };
}

function copy(markdown, [startText, endText]) {
  const editor = createEditor(markdown);
  render(
    <Plate editor={editor}>
      <PlateContent />
    </Plate>,
  );
  editor.tf.select({
    anchor: findPoint(editor, startText, 'start'),
    focus: findPoint(editor, endText, 'end'),
  });
  const content = {};
  const clipboard = {
    getData: type => content[type] ?? '',
    setData: (type, data) => {
      content[type] = data;
    },
  };
  editor.tf.setFragmentData(clipboard);
  return clipboard;
}

describe('tables', () => {
  it('should insert a table after the current block', () => {
    const markdown = edit('one\n\ntwo', ['one'], editor => {
      insertTable(editor);
      editor.tf.insertText('X');
    });

    expect(markdown).toEqual(
      `
one

| X   |     |     |
| --- | --- | --- |
|     |     |     |
|     |     |     |

two
`.trim(),
    );
  });

  it('should replace an empty paragraph with the table', () => {
    const editor = createEditor('');
    insertTable(editor);

    expect(editor.children.map(({ type }) => type)).toEqual(['table']);
  });

  it.each([
    ['a row above', { before: true }, insertTableRow, ['| a | b |', '| X | |', '| c | d |']],
    ['a row below', {}, insertTableRow, ['| a | b |', '| c | d |', '| X | |']],
    ['a column on the left', { before: true }, insertTableColumn, ['| | a | b |', '| X | c | d |']],
    ['a column on the right', {}, insertTableColumn, ['| a | | b |', '| c | X | d |']],
  ])('should insert %s', (_name, options, insert, [header, ...rows]) => {
    const markdown = edit(table, ['c'], editor => {
      insert(editor, options);
      editor.tf.insertText('X');
    });

    const [actualHeader, , ...actualRows] = markdown.replace(/ +/g, ' ').split('\n');
    expect([actualHeader, ...actualRows]).toEqual([header, ...rows]);
  });

  it('should delete rows and columns, and then the table', () => {
    const markdown = edit(table, ['a'], editor => {
      deleteTableRow(editor);
      expect(toMarkdown(editor)).toEqual('| c   | d   |\n| --- | --- |');
      deleteTableColumn(editor);
      expect(toMarkdown(editor)).toEqual('| d   |\n| --- |');
      deleteTableRow(editor);
      editor.tf.insertText('X');
    });

    expect(markdown).toEqual('X');
  });

  it('should delete the table', () => {
    expect(edit(`one\n\n${table}\n\ntwo`, ['c'], deleteTable)).toEqual('one\n\n\n\ntwo');
  });

  it('should keep the alignment of the other columns', () => {
    const editor = createEditor('| a | b |\n| :-: | --: |\n| c | d |');
    editor.tf.select(findPoint(editor, 'a', 'end'));

    insertTableColumn(editor);
    expect(editor.children[0].data.align).toEqual(['center', null, 'right']);

    deleteTableColumn(editor);
    editor.tf.select(findPoint(editor, 'a', 'end'));
    deleteTableColumn(editor);
    expect(editor.children[0].data.align).toEqual(['right']);
  });

  it('should go to the next cell with Tab and add a row at the end', () => {
    const markdown = edit(table, ['c'], editor => {
      editor.tf.tab({ reverse: false });
      editor.tf.insertText('1');
      editor.tf.tab({ reverse: false });
      editor.tf.insertText('2');
      editor.tf.tab({ reverse: true });
      editor.tf.insertText('3');
    });

    expect(markdown).toEqual(
      `
| a   | b   |
| --- | --- |
| c   | d13 |
| 2   |     |
`.trim(),
    );
  });

  it('should go to the cell below with Enter and leave the table from the last row', () => {
    const markdown = edit(table, ['a'], editor => {
      editor.tf.insertBreak();
      editor.tf.insertText('1');
      editor.tf.insertBreak();
      editor.tf.insertText('2');
    });

    expect(markdown).toEqual('| a   | b   |\n| --- | --- |\n| c1  | d   |\n\n2');
  });

  it('should go to the cell above and below with the arrow keys', () => {
    const markdown = edit(table, ['b'], editor => {
      editor.tf.moveLine({ reverse: false });
      editor.tf.insertText('1');
      editor.tf.select(editor.api.start([0, 1, 1]));
      editor.tf.moveLine({ reverse: true });
      editor.tf.insertText('2');
    });

    expect(markdown).toEqual('| a   | b2  |\n| --- | --- |\n| c   | d1  |');
  });

  it('should make room before and after a table with the arrow keys', () => {
    const markdown = edit(table, ['d'], editor => {
      editor.tf.moveLine({ reverse: false });
      editor.tf.insertText('after');
      editor.tf.select(editor.api.start([0]));
      editor.tf.moveLine({ reverse: true });
      editor.tf.insertText('before');
    });

    expect(markdown).toEqual(`before\n\n${table}\n\nafter`);
  });

  it.each([
    ['Backspace', 'd', 'start', 'deleteBackward'],
    ['Delete', 'c', 'end', 'deleteForward'],
  ])('should not merge cells with %s', (_name, text, edge, transform) => {
    const markdown = edit(table, [text], editor => {
      editor.tf.select(findPoint(editor, text, edge));
      editor.tf[transform]('character');
    });

    expect(markdown).toEqual(table);
  });

  it('should not move text into a table with Backspace', () => {
    const markdown = edit(`${table}\n\ntext`, ['text'], editor => {
      editor.tf.select(findPoint(editor, 'text', 'start'));
      editor.tf.deleteBackward('character');
      editor.tf.insertText('X');
    });

    expect(markdown).toEqual('| a   | b   |\n| --- | --- |\n| c   | dX  |\n\ntext');
  });

  it('should empty the selected cells', () => {
    const markdown = edit(table, ['b', 'c'], editor => editor.tf.insertText('X'));

    expect(markdown).toEqual('| a   | X   |\n| --- | --- |\n|     | d   |');
  });

  it('should empty the selected cells and delete the selected text outside of the table', () => {
    expect(edit(`one\n\n${table}`, ['one', 'c'], editor => editor.tf.deleteFragment())).toEqual(
      '|     |     |\n| --- | --- |\n|     | d   |'.replace(/^/, '\n\n'),
    );
    expect(
      edit(`${table}\n\none\n\ntwo`, ['b', 'one'], editor => editor.tf.deleteFragment()),
    ).toEqual('| a   |     |\n| --- | --- |\n|     |     |\n\ntwo');
  });

  it('should empty cells that have line breaks and code', () => {
    const editor = createEditor('| a<br>b | `c` |\n| --- | --- |\n| d<br>e | f |');
    const [lineBreak, path] = editor.api.node({ at: [], match: { type: 'break' } });
    expect(lineBreak).toBeDefined();
    editor.tf.select({
      anchor: editor.api.start(path),
      focus: findPoint(editor, 'd', 'end'),
    });
    editor.tf.insertText('X');

    expect(toMarkdown(editor)).toEqual('| aX    |     |\n| ----- | --- |\n| <br>e | f   |');
  });

  it('should delete a table that is selected as a whole', () => {
    expect(edit(table, ['a', 'd'], editor => editor.tf.insertText('X'))).toEqual('X');
    expect(edit(`${table}\n\none`, ['a', 'one'], editor => editor.tf.insertText('X'))).toEqual('X');
    expect(edit(`one\n\n${table}`, ['one', 'd'], editor => editor.tf.insertText('X'))).toEqual('X');
  });

  it.each([
    [table, code, otherTable],
    ['one', code, table],
    [table, code, 'one'],
    [table, code],
    [code, table],
    [table, otherTable, table],
    ['one', table, '* one\n* two', '> one'],
  ])('should replace everything if everything is selected: %#', (...blocks) => {
    const editor = createEditor(blocks.join('\n\n'));
    editor.tf.select([]);
    editor.tf.insertText('X');

    expect(toMarkdown(editor)).toEqual('X');
  });

  it('should delete the blocks between two selected cells or texts', () => {
    const editor = createEditor([table, otherTable, code, 'one'].join('\n\n'));
    selectRange(editor, ['c', 0], ['one', 1]);
    editor.tf.deleteFragment();
    editor.tf.insertText('X');

    expect(toMarkdown(editor)).toEqual('| a   | b   |\n| --- | --- |\n| X   |     |\n\nne');
  });

  it('should put the cursor before the text that stays after a deleted table', () => {
    const editor = createEditor(`${table}\n\none`);
    selectRange(editor, ['a', 0], ['one', 1]);
    editor.tf.insertText('X');

    expect(toMarkdown(editor)).toEqual('Xne');
  });

  it('should keep the block after a cell if the selection ends at its start', () => {
    const editor = createEditor(`${table}\n\n${code}\n\none`);
    editor.tf.select({ anchor: findPoint(editor, 'd', 'start'), focus: editor.api.start([1]) });
    editor.tf.insertText('X');

    expect(toMarkdown(editor)).toEqual(`${table.replace('d', 'X')}\n\n${code}\n\none`);
  });

  it('should replace the selected cells with a line break', () => {
    const markdown = edit(table, ['b', 'c'], editor => {
      editor.tf.insertSoftBreak();
      editor.tf.insertText('X');
    });

    expect(markdown).toEqual('| a   | <br />X |\n| --- | ------- |\n|     | d       |');
  });

  it('should not add a cell if Enter replaces a selection', () => {
    const markdown = edit(`${table}\n\none`, ['d', 'one'], editor => {
      editor.tf.insertBreak();
      editor.tf.insertText('X');
    });

    expect(markdown).toEqual('| a   | b   |\n| --- | --- |\n| c   |     |\n\nX');
  });

  it.each([
    ['a code block', code, ''],
    ['the marker of a list item', '* one', '\n\none'],
  ])('should delete %s after a table with Backspace', (_name, block, expected) => {
    const editor = createEditor(`${table}\n\n${block}`);
    editor.tf.select(editor.api.start([1]));
    editor.tf.deleteBackward('character');

    expect(toMarkdown(editor)).toEqual(`${table}${expected}`);
  });

  it('should delete words only in the cell', () => {
    const markdown = edit(table, ['d'], editor => {
      editor.tf.insertText(' one');
      editor.tf.deleteBackward('word');
      editor.tf.deleteBackward('word');
      editor.tf.deleteBackward('word');
    });

    expect(markdown).toEqual('| a   | b   |\n| --- | --- |\n| c   |     |');
  });

  it('should delete an empty paragraph after a table with Backspace', () => {
    const editor = createEditor(table);
    editor.tf.insertNodes({ type: 'p', children: [{ text: '' }] }, { at: [1], select: true });
    editor.tf.deleteBackward('character');

    expect(editor.children.map(({ type }) => type)).toEqual(['table']);
  });

  it('should change the columns of a row that is shorter than the others', () => {
    const uneven = '| a | b | c |\n| --- | --- | --- |\n| 1 |\n| 7 | 8 | 9 |';

    expect(edit(uneven, ['c'], insertTableColumn).replace(/ +/g, ' ')).toContain('\n| 1 | | | |\n');

    const editor = createEditor(uneven);
    editor.tf.select(findPoint(editor, 'a', 'end'));
    deleteTableColumn(editor);
    expect(editor.children[0].children[1].children).toEqual([
      { type: 'table-cell', children: [{ text: '' }] },
    ]);
  });

  it('should edit a table in a list item', () => {
    const list = `* one\n\n${table.replace(/^/gm, '  ')}\n* two`;
    function editList(change) {
      const editor = createEditor(list);
      editor.tf.select(findPoint(editor, 'd', 'end'));
      change(editor);
      editor.tf.insertText('X');
      return editor.children[0].children;
    }
    function getTexts(node) {
      return node.children ? node.children.flatMap(getTexts) : [node.text];
    }

    expect(editList(editor => editor.tf.tab({ reverse: false })).map(getTexts)).toEqual([
      ['one', 'a', 'b', 'c', 'd', 'X', ''],
      ['two'],
    ]);
    expect(editList(editor => editor.tf.insertBreak()).map(getTexts)).toEqual([
      ['one', 'a', 'b', 'c', 'd'],
      ['Xtwo'],
    ]);
    expect(editList(deleteTable).map(getTexts)).toEqual([['oneX'], ['two']]);
  });

  it.each([
    ['a table', `${table}\n\nX`, `${table}\n\n${otherTable}`],
    ['a list', 'X\n\n* one', `${otherTable}\n\n* one`],
    ['a blockquote', 'X\n\n> one', `${otherTable}\n\n> one`],
  ])('should paste a table into an empty paragraph next to %s', (_name, markdown, expected) => {
    const pasted = edit(markdown, ['X'], editor => {
      editor.tf.deleteBackward('character');
      editor.tf.insertFragment(toSlate(otherTable));
    });

    expect(pasted).toEqual(expected);
  });

  it('should paste a table after text and after a list', () => {
    const fragment = toSlate(table);
    function paste(editor) {
      editor.tf.insertFragment(fragment);
    }

    expect(edit('one\n\ntwo', ['one'], paste)).toEqual(`one\n\n${table}\n\ntwo`);
    expect(edit('* one\n* two', ['one'], paste)).toEqual(`* one\n* two\n\n${table}`);
  });

  it('should paste copied rows and cells as a table', () => {
    const [{ children: rows }] = toSlate(table);

    expect(edit('one', ['one'], editor => editor.tf.insertFragment(rows))).toEqual(
      `one\n\n${table}`,
    );
    expect(edit('one', ['one'], editor => editor.tf.insertFragment(rows[0].children))).toEqual(
      'one\n\n| a   | b   |\n| --- | --- |',
    );
  });

  it.each([
    ['a table and the text before it', ['one', 'd'], `one\n\n${table}`],
    ['the last row and the text after it', ['c', 'two'], '| c   | d   |\n| --- | --- |\n\ntwo'],
  ])('should paste %s without an empty header row', (_name, selection, expected) => {
    const clipboardData = copy(`one\n\n${table}\n\ntwo`, selection);
    const pasted = edit('X', ['X'], editor => {
      editor.tf.deleteBackward('character');
      handlePasteHtml({ event: { clipboardData, preventDefault: jest.fn() }, editor });
    });

    expect(pasted).toEqual(expected);
  });

  it('should paste blocks into a cell as lines', () => {
    const fragment = toSlate(`# one\n\n* two\n* **three**\n\n${table}`);

    expect(edit(table, ['c'], editor => editor.tf.insertFragment(fragment))).toContain(
      '| cone<br />two<br />**three**<br />a b<br />c d | d   |',
    );
  });

  it('should paste lines of text into a cell', () => {
    const markdown = edit(table, ['c'], editor =>
      editor.tf.insertTextData(getClipboard(' 1\r\n2 | 3\n')),
    );

    expect(markdown).toContain('| c1<br />2 \\| 3 | d   |');
  });

  it('should paste a part of a line as it is', () => {
    function paste(text) {
      return editor => editor.tf.insertTextData(getClipboard(text));
    }

    expect(edit(table, ['c'], paste(' X'))).toContain('| c X | d   |');
    expect(edit('| **c** |\n| --- |', ['c'], paste('X'))).toContain('| **cX** |');
  });

  it('should paste a table that has blocks in its cells', () => {
    const cell = { type: 'table-cell', children: toSlate('one\n\n* two\n* three') };
    const fragment = [{ type: 'table', children: [{ type: 'table-row', children: [cell] }] }];

    expect(edit('text', ['text'], editor => editor.tf.insertFragment(fragment))).toContain(
      '| one<br />two<br />three |',
    );
  });

  it('should not change a cell into a heading', () => {
    expect(edit(table, ['c'], editor => editor.tf.toggleBlock('h1'))).toEqual(table);
  });

  it('should keep line breaks and pipes in cells', () => {
    const markdown = `
| a            | b        |
| ------------ | -------- |
| c<br>d       | e \\| f   |
| g<br />**h** | \`i \\| j\` |
| k<br>        | <br>     |
| **l<br>m**   | n        |
`.trim();
    const editor = createEditor(markdown);

    expect(toMarkdown(editor)).toEqual(markdown);
    expect(editor.api.string([])).toContain('i | j');
    expect(editor.api.string([])).not.toContain('<br>');
  });
});
