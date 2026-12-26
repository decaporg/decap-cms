import times from 'lodash/times';
import { PathApi } from 'platejs';

import defaultEmptyBlock from './defaultEmptyBlock';

const NEW_TABLE_ROWS = 3;
const NEW_TABLE_COLUMNS = 3;

function createCell() {
  return { type: 'table-cell', children: [{ text: '' }] };
}

function createRow(columnCount) {
  return { type: 'table-row', children: times(columnCount, createCell) };
}

function countColumns(table) {
  return Math.max(...table.children.map(row => row.children.length));
}

export function getTableCell(editor, at = editor.selection?.focus) {
  const entry = at && editor.api.above({ at, match: { type: 'table-cell' } });
  if (!entry) return undefined;

  const [, path] = entry;
  const [rowIndex, columnIndex] = path.slice(-2);
  const tablePath = path.slice(0, -2);
  const [table] = editor.api.node(tablePath);
  return { path, rowIndex, columnIndex, tablePath, table };
}

export function isInTable(editor) {
  return !!editor.selection && editor.api.some({ match: { type: 'table-cell' } });
}

function selectCell(editor, tablePath, rowIndex, columnIndex) {
  const [row] = editor.api.node([...tablePath, rowIndex]);
  const column = Math.min(columnIndex, row.children.length - 1);
  editor.tf.select(editor.api.end([...tablePath, rowIndex, column]));
}

function setAlign(editor, { table, tablePath }, change) {
  if (Array.isArray(table.data?.align)) {
    const align = [...table.data.align];
    change(align);
    editor.tf.setNodes({ data: { ...table.data, align } }, { at: tablePath });
  }
}

export function insertTable(editor) {
  const table = {
    type: 'table',
    data: { align: times(NEW_TABLE_COLUMNS, () => null) },
    children: times(NEW_TABLE_ROWS, () => createRow(NEW_TABLE_COLUMNS)),
  };
  const blockPath = [editor.selection?.focus.path[0] ?? editor.children.length - 1];
  const [block] = editor.api.node(blockPath);
  const isEmptyParagraph = block.type === defaultEmptyBlock().type && editor.api.isEmpty(blockPath);
  const path = PathApi.next(blockPath);

  editor.tf.withoutNormalizing(() => {
    editor.tf.insertNodes(table, { at: path });
    editor.tf.select(editor.api.start(path));
    if (isEmptyParagraph) {
      editor.tf.removeNodes({ at: blockPath });
    }
  });
}

export function insertTableRow(editor, { before = false, columnIndex } = {}) {
  const cell = getTableCell(editor);
  const rowIndex = cell.rowIndex + (before ? 0 : 1);

  editor.tf.insertNodes(createRow(countColumns(cell.table)), { at: [...cell.tablePath, rowIndex] });
  selectCell(editor, cell.tablePath, rowIndex, columnIndex ?? cell.columnIndex);
}

export function insertTableColumn(editor, { before = false } = {}) {
  const cell = getTableCell(editor);
  const { table, tablePath, rowIndex } = cell;
  const columnIndex = cell.columnIndex + (before ? 0 : 1);

  editor.tf.withoutNormalizing(() => {
    table.children.forEach((row, index) => {
      const missingCells = times(Math.max(0, columnIndex - row.children.length), createCell);
      const at = [...tablePath, index, Math.min(columnIndex, row.children.length)];
      editor.tf.insertNodes([...missingCells, createCell()], { at });
    });
    setAlign(editor, cell, align => align.splice(columnIndex, 0, null));
  });
  selectCell(editor, tablePath, rowIndex, columnIndex);
}

/** A list item cannot contain a paragraph, so there the cursor goes to the text before the path. */
export function insertEmptyBlock(editor, path) {
  const [parent] = editor.api.parent(path);
  if (parent.type === 'li' && PathApi.hasPrevious(path)) {
    editor.tf.select(editor.api.end(PathApi.previous(path)));
    return;
  }
  editor.tf.insertNodes(defaultEmptyBlock(), { at: path });
  editor.tf.select(editor.api.start(path));
}

export function deleteTable(editor) {
  const { tablePath } = getTableCell(editor);
  editor.tf.withoutNormalizing(() => {
    editor.tf.removeNodes({ at: tablePath });
    insertEmptyBlock(editor, tablePath);
  });
}

export function deleteTableRow(editor) {
  const { table, tablePath, rowIndex, columnIndex } = getTableCell(editor);
  if (table.children.length === 1) {
    deleteTable(editor);
    return;
  }

  editor.tf.removeNodes({ at: [...tablePath, rowIndex] });
  selectCell(editor, tablePath, Math.min(rowIndex, table.children.length - 2), columnIndex);
}

export function deleteTableColumn(editor) {
  const cell = getTableCell(editor);
  const { table, tablePath, rowIndex, columnIndex } = cell;
  if (countColumns(table) === 1) {
    deleteTable(editor);
    return;
  }

  editor.tf.withoutNormalizing(() => {
    table.children.forEach((row, index) => {
      if (columnIndex >= row.children.length) return;
      if (row.children.length === 1) {
        editor.tf.insertNodes(createCell(), { at: [...tablePath, index, 1] });
      }
      editor.tf.removeNodes({ at: [...tablePath, index, columnIndex] });
    });
    setAlign(editor, cell, align => align.splice(columnIndex, 1));
  });
  selectCell(editor, tablePath, rowIndex, columnIndex);
}

export function selectNextCell(editor, { tablePath, table, rowIndex, columnIndex }) {
  if (columnIndex < table.children[rowIndex].children.length - 1) {
    selectCell(editor, tablePath, rowIndex, columnIndex + 1);
  } else if (rowIndex < table.children.length - 1) {
    selectCell(editor, tablePath, rowIndex + 1, 0);
  } else {
    insertTableRow(editor, { columnIndex: 0 });
  }
}

export function selectPreviousCell(editor, { tablePath, table, rowIndex, columnIndex }) {
  if (columnIndex > 0) {
    selectCell(editor, tablePath, rowIndex, columnIndex - 1);
  } else {
    selectCell(editor, tablePath, rowIndex - 1, table.children[rowIndex - 1].children.length - 1);
  }
}

export function selectCellInNextRow(editor, cell, { reverse = false } = {}) {
  const rowIndex = cell.rowIndex + (reverse ? -1 : 1);
  if (cell.table.children[rowIndex]) {
    selectCell(editor, cell.tablePath, rowIndex, cell.columnIndex);
  } else {
    leaveTable(editor, cell.tablePath, { reverse });
  }
}

/**
 * Selects the block next to the table. A document can start or end with a table, so it adds the block if necessary.
 * A list cannot contain that block, so there it goes to the next item or leaves the list.
 */
function leaveTable(editor, tablePath, { reverse }) {
  const siblingPath = reverse
    ? PathApi.hasPrevious(tablePath) && PathApi.previous(tablePath)
    : PathApi.next(tablePath);
  const [sibling] = (siblingPath && editor.api.node(siblingPath)) || [];
  const isMissing = !sibling || sibling.type === 'table';
  const path = isMissing && reverse ? tablePath : siblingPath;
  const [parent, parentPath] = editor.api.parent(tablePath);

  if (isMissing && ['li', 'ul', 'ol'].includes(parent.type)) {
    leaveTable(editor, parentPath, { reverse });
    return;
  }
  if (isMissing) {
    editor.tf.insertNodes(defaultEmptyBlock(), { at: path });
  }
  editor.tf.select(reverse ? editor.api.end(path) : editor.api.start(path));
}
