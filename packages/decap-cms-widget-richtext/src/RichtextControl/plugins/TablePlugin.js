import { createSlatePlugin, PathApi, PointApi, RangeApi } from 'platejs';
import { toPlatePlugin } from 'platejs/react';

import TableElement from '../components/Element/TableElement';
import TableRowElement from '../components/Element/TableRowElement';
import TableCellElement from '../components/Element/TableCellElement';
import {
  getTableCell,
  insertEmptyBlock,
  isInTable,
  selectCellInNextRow,
  selectNextCell,
  selectPreviousCell,
} from '../tableHandler';

function createBreak() {
  return { type: 'break', children: [{ text: '' }] };
}

/** A Markdown table cell cannot contain blocks, so each block becomes a line, and the cells of a row share a line. */
function getInlineNodes(editor, nodes) {
  return nodes.reduce((inlineNodes, node) => {
    if (!node.children) {
      const text = node.text.replace(/\s*\n\s*/g, ' ');
      return text ? [...inlineNodes, { ...node, text }] : inlineNodes;
    }
    if (editor.api.isInline(node)) {
      return [...inlineNodes, node];
    }
    const children = editor.api.isVoid(node) ? [] : getInlineNodes(editor, node.children);
    const separator = node.type === 'table-cell' ? { text: ' ' } : createBreak();
    return inlineNodes.length > 0 && children.length > 0
      ? [...inlineNodes, separator, ...children]
      : [...inlineNodes, ...children];
  }, []);
}

function wrapSiblings(nodes, type, wrapperType) {
  let wrapper;
  return nodes.reduce((result, node) => {
    if (node.type !== type) {
      wrapper = undefined;
      return [...result, node];
    }
    if (wrapper) {
      wrapper.children.push(node);
      return result;
    }
    wrapper = { type: wrapperType, children: [node] };
    return [...result, wrapper];
  }, []);
}

function flattenCells(editor, node) {
  if (node.type === 'table-cell') {
    const children = getInlineNodes(editor, node.children);
    return { ...node, children: children.length > 0 ? children : [{ text: '' }] };
  }
  return node.children
    ? { ...node, children: node.children.map(child => flattenCells(editor, child)) }
    : node;
}

/** A selection in a table is copied without the table, or also without the row. */
function completeTables(editor, nodes) {
  const rows = wrapSiblings(nodes, 'table-cell', 'table-row');
  return wrapSiblings(rows, 'table-row', 'table').map(node => flattenCells(editor, node));
}

/** Splits a paragraph, but goes after a list or a blockquote. */
function insertBlocks(editor, nodes) {
  const [, path] = editor.api.block();
  const isEmptyBlock = path.length === 1 && editor.api.isEmpty(path);
  const at = isEmptyBlock || path.length > 1 ? PathApi.next([path[0]]) : undefined;

  editor.tf.withoutNormalizing(() => {
    editor.tf.insertNodes(nodes, { at, select: true });
    if (isEmptyBlock) {
      editor.tf.removeNodes({ at: path });
    }
  });
}

function isSameCell(cell, otherCell) {
  return cell && otherCell ? PathApi.equals(cell.path, otherCell.path) : cell === otherCell;
}

function isSelectionAcrossCells(editor) {
  if (!editor.selection || RangeApi.isCollapsed(editor.selection)) return false;
  const [startCell, endCell] = RangeApi.edges(editor.selection).map(point =>
    getTableCell(editor, point),
  );
  return !isSameCell(startCell, endCell);
}

/** A selection of complete lines also has the start of the next block. */
function getSelectedRange(editor) {
  const end = RangeApi.end(editor.selection);
  const isExact = getTableCell(editor, end) || PointApi.equals(end, editor.api.end([]));
  return isExact ? editor.selection : editor.api.unhangRange(editor.selection, { voids: true });
}

/** Text of one cell or block must not move into another one, so this removes whole blocks and empties the others. */
function deleteAcrossCells(editor) {
  const range = getSelectedRange(editor);
  const [start, end] = RangeApi.edges(range);
  const isStartInText =
    !getTableCell(editor, start) && !editor.api.isVoid(editor.api.block({ at: start })[0]);
  const blocks = [];
  const texts = [];

  function collect(children, parentPath) {
    children.forEach((node, index) => {
      const path = [...parentPath, index];
      const nodeRange = editor.api.range(path);
      const selected = RangeApi.intersection(range, nodeRange);
      if (!selected) return;

      const isStartBlock = isStartInText && PathApi.isAncestor(path, start.path);
      const isPart = ['table-row', 'table-cell', 'lic'].includes(node.type);
      if (RangeApi.equals(selected, nodeRange) && !isStartBlock && !isPart) {
        blocks.push(editor.api.pathRef(path));
      } else if (editor.api.hasBlocks(node)) {
        collect(node.children, path);
      } else if (RangeApi.isExpanded(selected)) {
        texts.push(editor.api.rangeRef(selected));
      }
    });
  }
  collect(editor.children, []);

  const [startBlockRef, endBlockRef] = [start, end].map(at =>
    editor.api.pathRef(editor.api.block({ at })[1]),
  );
  const isEndInTable = !!getTableCell(editor, end);
  const firstBlockPath = blocks[0]?.current;

  editor.tf.withoutNormalizing(() => {
    texts.forEach(ref => editor.tf.delete({ at: ref.unref() }));
    blocks.forEach(ref => editor.tf.removeNodes({ at: ref.unref() }));
    const startPath = startBlockRef.unref();
    const endPath = endBlockRef.unref();
    if (startPath) {
      editor.tf.select(editor.api.end(startPath));
    } else if (endPath && !isEndInTable) {
      editor.tf.select(editor.api.start(endPath));
    } else {
      insertEmptyBlock(editor, firstBlockPath);
    }
  });
}

function getClientRects(editor, range) {
  return Array.from(editor.api.toDOMRange(range)?.getClientRects() ?? []);
}

/** The browser would move the cursor to the next cell, not to the next row. */
function isOnEdgeLine(editor, path, { reverse }) {
  const point = editor.selection.anchor;
  if (reverse ? editor.api.isStart(point, path) : editor.api.isEnd(point, path)) return true;

  const caret = getClientRects(editor, editor.selection).at(-1);
  const lines = getClientRects(editor, editor.api.range(path));
  if (!caret || lines.length === 0) return false;

  const distance = reverse
    ? caret.top - Math.min(...lines.map(({ top }) => top))
    : Math.max(...lines.map(({ bottom }) => bottom)) - caret.bottom;
  return distance < caret.height / 2;
}

/** Returns true if the point next to the cursor is in another cell, or on the other side of the edge of a table. */
function handleDeleteAtEdge(editor, unit, { reverse }) {
  if (!editor.selection || RangeApi.isExpanded(editor.selection)) return false;

  const point = editor.selection.anchor;
  const cell = getTableCell(editor, point);
  const target = reverse ? editor.api.before(point, { unit }) : editor.api.after(point, { unit });
  if (isSameCell(cell, target && getTableCell(editor, target))) return false;

  if (cell) {
    const edge = reverse ? editor.api.start(cell.path) : editor.api.end(cell.path);
    if (!PointApi.equals(point, edge)) {
      editor.tf.delete({ at: { anchor: point, focus: edge } });
    }
    return true;
  }

  const [block, blockPath] = editor.api.block({ at: point });
  // Backspace takes the first block out of a list or a blockquote
  if (editor.api.isVoid(block) || (reverse && blockPath.length > 1)) return false;

  const isBlockEmpty = editor.api.isEmpty(blockPath);
  editor.tf.select(target);
  if (isBlockEmpty) {
    editor.tf.removeNodes({ at: blockPath });
  }
  return true;
}

const tablePlugin = createSlatePlugin({
  key: 'table',
  node: {
    isElement: true,
    component: TableElement,
  },
}).overrideEditor(
  ({
    editor,
    tf: {
      insertBreak,
      insertSoftBreak,
      tab,
      moveLine,
      deleteBackward,
      deleteForward,
      deleteFragment,
      insertText,
      insertFragment,
      insertTextData,
      toggleBlock,
    },
  }) => ({
    transforms: {
      insertBreak() {
        if (isSelectionAcrossCells(editor)) {
          deleteAcrossCells(editor);
        }
        const cell = getTableCell(editor);
        if (cell) {
          selectCellInNextRow(editor, cell);
        } else {
          insertBreak();
        }
      },

      insertSoftBreak() {
        if (isSelectionAcrossCells(editor)) {
          deleteAcrossCells(editor);
        }
        if (getTableCell(editor)) {
          editor.tf.insertNodes([createBreak(), { text: '' }], { select: true });
        } else {
          insertSoftBreak();
        }
      },

      tab(options) {
        const cell = getTableCell(editor);
        const isFirstCell = cell?.rowIndex === 0 && cell.columnIndex === 0;
        if (!cell || (options.reverse && isFirstCell)) {
          return tab(options);
        }
        if (options.reverse) {
          selectPreviousCell(editor, cell);
        } else {
          selectNextCell(editor, cell);
        }
        return true;
      },

      moveLine(options) {
        const cell = getTableCell(editor);
        const isMoveToRow =
          cell &&
          RangeApi.isCollapsed(editor.selection) &&
          isOnEdgeLine(editor, cell.path, options);
        if (!isMoveToRow) return moveLine(options);
        selectCellInNextRow(editor, cell, options);
        return true;
      },

      deleteBackward(unit) {
        if (!handleDeleteAtEdge(editor, unit, { reverse: true })) {
          deleteBackward(unit);
        }
      },

      deleteForward(unit) {
        if (!handleDeleteAtEdge(editor, unit, { reverse: false })) {
          deleteForward(unit);
        }
      },

      deleteFragment(options) {
        if (isSelectionAcrossCells(editor)) {
          deleteAcrossCells(editor);
        } else {
          deleteFragment(options);
        }
      },

      insertText(text, options) {
        if (!options?.at && isSelectionAcrossCells(editor)) {
          deleteAcrossCells(editor);
        }
        insertText(text, options);
      },

      insertFragment(fragment, options) {
        const nodes = completeTables(editor, fragment);
        const hasTable = nodes.some(({ type }) => type === 'table');
        if (options?.at || !editor.selection || !(hasTable || isInTable(editor))) {
          insertFragment(fragment, options);
          return;
        }

        if (RangeApi.isExpanded(editor.selection)) {
          editor.tf.deleteFragment();
        }
        if (getTableCell(editor)) {
          editor.tf.insertNodes(getInlineNodes(editor, nodes), { select: true });
        } else if (hasTable) {
          insertBlocks(editor, nodes);
        } else {
          insertFragment(fragment, options);
        }
      },

      insertTextData(data) {
        const text = data.getData('text/plain');
        if (!/[\r\n]/.test(text) || !getTableCell(editor)) {
          return insertTextData(data);
        }
        const lines = text.trim().split(/\r\n|\r|\n/);
        editor.tf.insertFragment(lines.map(line => ({ type: 'p', children: [{ text: line }] })));
        return true;
      },

      toggleBlock(type, options) {
        if (!isInTable(editor)) {
          toggleBlock(type, options);
        }
      },
    },
  }),
);

const tableRowPlugin = createSlatePlugin({
  key: 'table-row',
  node: {
    isElement: true,
    component: TableRowElement,
  },
});

const tableCellPlugin = createSlatePlugin({
  key: 'table-cell',
  node: {
    isElement: true,
    component: TableCellElement,
  },
});

const TablePlugin = toPlatePlugin(tablePlugin);
const TableRowPlugin = toPlatePlugin(tableRowPlugin);
const TableCellPlugin = toPlatePlugin(tableCellPlugin);

export { TablePlugin, TableRowPlugin, TableCellPlugin };
