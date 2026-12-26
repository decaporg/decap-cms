import { NodeApi, PathApi } from 'platejs';
import { createPlatePlugin } from 'platejs/react';

/** A rule has no text in Markdown, so a rule that gets text becomes a text block. */
const ThematicBreakPlugin = createPlatePlugin({
  key: 'thematic-break',
  node: { isElement: true },
}).overrideEditor(({ editor, tf: { normalizeNode } }) => ({
  transforms: {
    normalizeNode([node, path], options) {
      if (node.type === 'thematic-break' && node.children.some(child => child.text !== '')) {
        const isItemText = NodeApi.parent(editor, path).type === 'li' && !PathApi.hasPrevious(path);
        editor.tf.setNodes({ type: isItemText ? 'lic' : 'p' }, { at: path });
      } else {
        normalizeNode([node, path], options);
      }
    },
  },
}));

export default ThematicBreakPlugin;
