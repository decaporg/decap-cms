import { NodeApi, PathApi } from 'platejs';
import { ListPlugin } from '@platejs/list-classic/react';

const invalidItemChildTypes = ['li', 'table-row', 'table-cell'];
const tableTypes = ['table', 'table-row', 'table-cell'];
const listTypes = ['ul', 'ol', 'li'];

function isList(node) {
  return ['ul', 'ol'].includes(node?.type);
}

/** The list plugin only supports items with one text block and one nested list. */
function isSupportedByListPlugin(item) {
  const [text, list, ...others] = item.children;
  return text?.type === 'lic' && (!list || isList(list)) && others.length === 0;
}

function hasNode(nodes, isMatch) {
  return nodes.some(node => isMatch(node) || hasNode(node.children ?? [], isMatch));
}

function hasUnsupportedItem(nodes) {
  return hasNode(nodes, node => node.type === 'li' && !isSupportedByListPlugin(node));
}

function isInSupportedItems(editor, at) {
  const items = at ? Array.from(editor.api.nodes({ at, match: { type: 'li' } })) : [];
  return items.every(([item]) => isSupportedByListPlugin(item));
}

function isSelectionInSupportedItems(editor) {
  const edges = editor.selection ? editor.api.edges(editor.selection) : [];
  return edges.every(point => isInSupportedItems(editor, point));
}

function isNestedItem(editor, itemPath) {
  const [, listPath] = editor.api.parent(itemPath);
  return editor.api.parent(listPath)?.[0].type === 'li';
}

function isText(node) {
  return /^(p|lic|h[1-6])$/.test(node.type);
}

/** Slate inserts the rows of a table and the items of a list without the table or list. */
function toParagraphs(editor, nodes, wrapperTypes) {
  return nodes.flatMap(node => {
    if (!node.children) {
      return node;
    }
    const children = toParagraphs(editor, node.children, wrapperTypes);
    const isWrapper =
      wrapperTypes.includes(node.type) && children.some(child => editor.api.isBlock(child));
    const isParagraph = ['lic', 'table-cell'].includes(node.type);
    return isWrapper ? children : { ...node, ...(isParagraph && { type: 'p' }), children };
  });
}

function moveNodes(editor, paths, to) {
  const refs = paths.map(path => editor.api.pathRef(path));
  refs.forEach((ref, index) => {
    editor.tf.moveNodes({ at: ref.unref(), to: [...PathApi.parent(to), to.at(-1) + index] });
  });
}

function getNextSiblings(editor, path) {
  const { children } = NodeApi.parent(editor, path);
  return children.map((_, index) => [...PathApi.parent(path), index]).slice(path.at(-1) + 1);
}

function appendToNestedList(editor, itemPath, paths, type) {
  const { children } = NodeApi.get(editor, itemPath);
  let listPath = [...itemPath, children.length - 1];
  if (!isList(children.at(-1))) {
    listPath = [...itemPath, children.length];
    editor.tf.insertNodes({ type, children: [] }, { at: listPath });
  }
  moveNodes(editor, paths, [...listPath, NodeApi.get(editor, listPath).children.length]);
}

function indentItem(editor, path) {
  if (PathApi.hasPrevious(path)) {
    const { type } = NodeApi.parent(editor, path);
    appendToNestedList(editor, PathApi.previous(path), [path], type);
  }
}

function outdentItem(editor, path) {
  const [list, listPath] = editor.api.parent(path);
  if (!isNestedItem(editor, path)) {
    return;
  }
  const nextItems = getNextSiblings(editor, path);
  if (nextItems.length > 0) {
    appendToNestedList(editor, path, nextItems, list.type);
  }
  const nextBlocks = getNextSiblings(editor, listPath);
  moveNodes(editor, nextBlocks, [...path, NodeApi.get(editor, path).children.length]);
  editor.tf.moveNodes({ at: path, to: PathApi.next(PathApi.parent(listPath)) });
}

function splitBlock(editor, [block, path]) {
  const isFirst = !PathApi.hasPrevious(path);
  const splitType = isFirst ? 'li' : block.type;
  editor.tf.withoutNormalizing(() => {
    const isStart = editor.api.isStart(editor.selection.focus, path);
    editor.tf.splitNodes({ match: node => node.type === splitType, always: true });
    editor.tf.setNodes({ type: isFirst ? 'lic' : 'p' }, isStart ? { at: path } : {});
  });
}

function liftFirstBlock(editor, itemPath) {
  editor.tf.liftNodes({ at: [...itemPath, 0] });
  // Without `voids`, Slate splits the list after a code block at the start of the next item.
  editor.tf.liftNodes({ at: itemPath, voids: true });
}

/** Enter in an empty text block starts a new item, and moves an empty item out of the list. */
function liftEmptyBlock(editor, path) {
  const itemPath = PathApi.parent(path);
  if (PathApi.hasPrevious(path)) {
    editor.tf.splitNodes({ at: path });
    editor.tf.setNodes({ type: 'lic' }, { at: [...PathApi.next(itemPath), 0] });
  } else if (isNestedItem(editor, itemPath)) {
    outdentItem(editor, itemPath);
  } else {
    liftFirstBlock(editor, itemPath);
  }
}

export default ListPlugin.configure({
  options: {
    validLiChildrenTypes: ['shortcode'],
  },
}).overrideEditor(
  ({
    editor,
    tf: {
      deleteBackward,
      deleteForward,
      deleteFragment,
      insertBreak,
      insertFragment,
      normalizeNode,
      tab,
    },
  }) => ({
    transforms: {
      insertBreak() {
        if (isSelectionInSupportedItems(editor)) {
          insertBreak();
          return;
        }
        const isExpanded = editor.api.isExpanded();
        if (isExpanded) {
          editor.tf.delete();
        }
        const [block, path] = editor.api.block();
        const isEmpty = editor.api.isEmpty(editor.selection, { block: true });
        if (NodeApi.parent(editor, path).type === 'li' && isText(block)) {
          if (isExpanded || !isEmpty) {
            splitBlock(editor, [block, path]);
          } else {
            editor.tf.withoutNormalizing(() => liftEmptyBlock(editor, path));
          }
        } else if (isEmpty) {
          // The list plugin moves the whole item, also if the empty block is in a table or quote.
          editor.tf.splitNodes({ always: true });
        } else {
          insertBreak();
        }
      },
      insertFragment(fragment, options) {
        if (editor.api.isExpanded() && !isSelectionInSupportedItems(editor)) {
          editor.tf.delete();
        }
        const [item, itemPath] = editor.api.above({ match: { type: 'li' } }) ?? [];
        const isInItem = editor.api.some({ match: { type: 'li' } });
        const isInFirstText = editor.api.some({
          match: (node, path) => node.type === 'lic' && !PathApi.hasPrevious(path),
        });
        const hasTable = hasNode(fragment, node => node.type === 'table');
        if (item && !isInFirstText) {
          insertFragment(toParagraphs(editor, fragment, [...tableTypes, ...listTypes]), options);
        } else if (hasUnsupportedItem(fragment) || (isInItem && hasTable)) {
          insertFragment(toParagraphs(editor, fragment, tableTypes), options);
        } else if (item?.children[1] && !isList(item.children[1]) && isList(fragment[0])) {
          // The list plugin adds nested items to the second block, even if it is not a list.
          editor.tf.withoutNormalizing(() => {
            const nestedList = { type: fragment[0].type, children: [] };
            editor.tf.insertNodes(nestedList, { at: [...itemPath, 1] });
            insertFragment(fragment, options);
          });
        } else {
          insertFragment(fragment, options);
        }
      },
      deleteBackward(unit) {
        const isAtStart = editor.api.isAt({ start: true, match: { type: 'li' } });
        const [, path] = editor.api.above({ match: { type: 'li' } }) ?? [];
        const previousPath = path && PathApi.hasPrevious(path) && PathApi.previous(path);
        if (!isAtStart || [path, previousPath].every(at => isInSupportedItems(editor, at))) {
          deleteBackward(unit);
        } else if (isNestedItem(editor, path)) {
          editor.tf.delete({ unit, reverse: true });
        } else {
          editor.tf.withoutNormalizing(() => liftFirstBlock(editor, path));
        }
      },
      deleteForward(unit) {
        const at = editor.selection?.focus;
        const isInItem = editor.api.some({ match: { type: 'li' } });
        const isEmptyBlock = editor.api.isEmpty(editor.selection, { block: true });
        const next = at && editor.api.after(at);
        const [, nextItemPath] =
          (next && editor.api.above({ at: next, match: { type: 'li' } })) ?? [];
        const isSupported = [at, nextItemPath].every(item => isInSupportedItems(editor, item));
        if (isSupported || (!isInItem && isEmptyBlock)) {
          deleteForward(unit);
        } else {
          editor.tf.delete({ unit });
        }
      },
      deleteFragment(direction) {
        if (isSelectionInSupportedItems(editor)) {
          deleteFragment(direction);
        } else {
          editor.tf.delete({ reverse: direction === 'backward' });
        }
      },
      tab(options) {
        const topBlocks = editor.selection ? editor.api.blocks({ mode: 'highest' }) : [];
        if (!hasUnsupportedItem(topBlocks.map(([block]) => block))) {
          return tab(options);
        }
        const [anchor, focus] = editor.api.edges(editor.selection);
        const at = editor.api.unhangRange({ anchor, focus });
        editor.tf.select(at);
        const blocks = editor.api.blocks({ at, mode: 'lowest' });
        const paths = blocks.flatMap(([, path]) => {
          const item = editor.api.above({ at: path, match: { type: 'li' } });
          return item ? [item[1]] : [];
        });
        if (paths.length === 0) {
          return tab(options);
        }
        const items = paths
          .filter(path => !paths.some(other => PathApi.isAncestor(other, path)))
          .filter((path, index, all) => index === 0 || !PathApi.equals(path, all[index - 1]))
          .map(path => editor.api.pathRef(path));
        editor.tf.withoutNormalizing(() => {
          if (options.reverse) {
            items.reverse().forEach(item => outdentItem(editor, item.unref()));
          } else {
            items.forEach(item => indentItem(editor, item.unref()));
          }
        });
        return true;
      },
      normalizeNode([node, path], options) {
        const isUndoOrRedo = editor.api.isSaving() === false;
        if (isUndoOrRedo && (isList(node) || node.children?.some(isList))) {
          // The history does not contain changes that are made here, so its next step would fail.
          return;
        }
        const cursorPath = editor.selection?.focus.path ?? [];
        const nextListIndex = node.children?.findIndex(
          (child, index) =>
            isList(child) &&
            child.type === node.children[index - 1]?.type &&
            [index - 1, index].some(i => PathApi.isAncestor([...path, i], cursorPath)),
        );
        if (nextListIndex > 0) {
          // The list plugin joins the lists later, and undo then changes the block after them.
          editor.tf.mergeNodes({ at: [...path, nextListIndex] });
          return;
        }
        const isItem = node.type === 'li' && node.children.length > 0;
        if (isItem && node.children.length === 1 && isList(node.children[0])) {
          // The list plugin removes the first item of the outer list here.
          editor.tf.unwrapNodes({ at: [...path, 0] });
          editor.tf.unwrapNodes({ at: path });
          return;
        }

        const isValidItem =
          isItem &&
          node.children.every(
            child => editor.api.isBlock(child) && !invalidItemChildTypes.includes(child.type),
          ) &&
          node.children[0].type !== 'p' &&
          !(node.children[0].type === 'lic' && editor.api.isBlock(node.children[0].children[0]));

        // The list plugin merges the blocks of a list item into one block and loses text.
        if (!isValidItem) {
          normalizeNode([node, path], options);
        }
      },
    },
  }),
);
