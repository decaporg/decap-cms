import { runInNewContext } from 'vm';
import { Map, fromJS } from 'immutable';
import { createPlateEditor, ParagraphPlugin } from 'platejs/react';
import { HeadingPlugin } from '@platejs/basic-nodes/react';
import { LinkPlugin } from '@platejs/link/react';

import image from '../../../../decap-cms-editor-component-image/src';
import { markdownToSlate, slateToMarkdown } from '../../serializers';
import { mergeMediaConfig } from '../mergeMediaConfig';
import ExtendedBlockquotePlugin from '../plugins/ExtendedBlockquotePlugin';
import ListPlugin from '../plugins/ListPlugin';
import ShortcodePlugin from '../plugins/ShortcodePlugin';
import { TablePlugin, TableRowPlugin, TableCellPlugin } from '../plugins/TablePlugin';
import ThematicBreakPlugin from '../plugins/ThematicBreakPlugin';
import filterInlineEditorComponents from '../../filterInlineEditorComponents';

describe('VisualEditor', () => {
  it('should exclude inline editor components', () => {
    const editorComponents = Map({
      block: { id: 'block' },
      inline: { id: 'inline', type: 'inline' },
    });

    expect(filterInlineEditorComponents(editorComponents).keySeq().toArray()).toEqual(['block']);
  });

  it('should preserve block images inside list items', () => {
    const markdown = `1. First step.
2. Last step.

   ![Screenshot](/img/screenshot.png)`;
    const editorComponents = Map({ image });
    const value = markdownToSlate(markdown, { editorComponents });
    const editor = createPlateEditor({
      plugins: [ParagraphPlugin, ListPlugin, ShortcodePlugin],
      shouldNormalizeEditor: true,
      value,
    });

    expect(slateToMarkdown(editor.children, {}, editorComponents)).toEqual(markdown);
  });

  describe('editing a list loaded from markdown', () => {
    function editAfter(markdown, text, edit) {
      const editorComponents = Map();
      const editor = createPlateEditor({
        plugins: [
          ParagraphPlugin,
          HeadingPlugin,
          LinkPlugin,
          ListPlugin,
          ExtendedBlockquotePlugin,
          ShortcodePlugin,
          TablePlugin,
          TableRowPlugin,
          TableCellPlugin,
          ThematicBreakPlugin,
        ],
        value: markdownToSlate(markdown, { editorComponents }),
      });
      const [, path] = editor.api.node({ at: [], match: node => node.text === text });
      editor.tf.select(editor.api.end(path));
      edit(editor.tf);
      return slateToMarkdown(editor.children, {}, editorComponents);
    }

    it('should keep the item when a new item is added after it', () => {
      const result = editAfter('* one\n* two', 'one', tf => {
        tf.insertBreak();
        tf.insertText('new');
      });

      expect(result).toEqual('* one\n* new\n* two');
    });

    it('should join the next item when delete is pressed at the end', () => {
      expect(editAfter('* one\n* two', 'one', tf => tf.deleteForward())).toEqual('* onetwo');
    });

    it('should keep the other blocks of an item when its text changes', () => {
      const result = editAfter('* one\n\n  two\n\n  > quote\n* three', 'one', tf =>
        tf.insertText('!'),
      );

      expect(result).toEqual('* one!\n\n  two\n\n  > quote\n* three');
    });

    it('should move the other blocks of an item to the new item when enter is pressed', () => {
      const result = editAfter('* one\n\n  two\n\n  > quote', 'one', tf => {
        tf.insertBreak();
        tf.insertText('new');
      });

      expect(result).toEqual('* one\n* new\n\n  two\n\n  > quote');
    });

    it('should indent an item below the other blocks of the previous item', () => {
      const result = editAfter('* one\n\n  > quote\n\n  * two\n* three', 'three', tf =>
        tf.tab({ reverse: false }),
      );

      expect(result).toEqual('* one\n\n  > quote\n\n  * two\n  * three');
    });

    it('should outdent an item with its other blocks above the next items', () => {
      const result = editAfter('* one\n  * two\n\n    > quote\n  * three', 'two', tf =>
        tf.tab({ reverse: true }),
      );

      expect(result).toEqual('* one\n* two\n\n  > quote\n\n  * three');
    });

    it('should indent an item below an item that starts with a heading', () => {
      const result = editAfter('* # one\n* two', 'two', tf => tf.tab({ reverse: false }));

      expect(result).toEqual('* # one\n\n  * two');
    });

    it('should not outdent an item out of a quote', () => {
      const result = editAfter('* one\n* > * two', 'two', tf => tf.tab({ reverse: true }));

      expect(result).toEqual('* one\n* > * two');
    });

    it('should keep the previous item when an item only contains a list', () => {
      const result = editAfter('* one\n* * two', 'two', tf => tf.insertText('!'));

      expect(result).toEqual('* one\n* two!');
    });

    it('should keep the next item when an indented item is deleted', () => {
      const markdown = '* one\n* two\n* three\n* four\n\n  > quote';
      const result = editAfter(markdown, 'one', tf => {
        tf.select({
          anchor: { path: [0, 1, 0, 0], offset: 0 },
          focus: { path: [0, 2, 0, 0], offset: 0 },
        });
        tf.tab({ reverse: false });
        tf.deleteFragment();
      });

      expect(result).toEqual('* one\n\n  *\n* three\n* four\n\n  > quote');
    });

    it('should indent a selected item with several blocks by one level', () => {
      const markdown = '* one\n  * two\n* three\n  * four\n\n  five';
      const result = editAfter(markdown, 'five', tf => {
        tf.select({
          anchor: { path: [0, 1, 0, 0], offset: 0 },
          focus: { path: [0, 1, 2, 0], offset: 4 },
        });
        tf.tab({ reverse: false });
      });

      expect(result).toEqual('* one\n\n  * two\n  * three\n\n    * four\n\n    five');
    });

    it('should keep the blocks after a selection that is deleted', () => {
      const result = editAfter('* one\n  * two\n\n    > quote', 'one', tf => {
        tf.select({
          anchor: { path: [0, 0, 0, 0], offset: 1 },
          focus: { path: [0, 0, 1, 0, 0, 0], offset: 2 },
        });
        tf.deleteFragment();
      });

      expect(result).toEqual('* oo\n\n  * > quote');
    });

    it('should keep the order of the blocks when backspace joins two items', () => {
      const markdown = '* one\n  * two\n\n    > quote\n  * three\n    * four';
      const result = editAfter(markdown, 'three', tf => {
        tf.move({ distance: 5, reverse: true });
        tf.deleteBackward();
      });

      expect(result).toEqual('* one\n\n  * two\n\n    > quotethree\n  * four');
    });

    it('should keep the text when backspace joins an item to a horizontal rule', () => {
      const result = editAfter('* one\n\n  ---\n\n  * two', 'two', tf => {
        tf.move({ distance: 3, reverse: true });
        tf.deleteBackward();
      });

      expect(result).toEqual('* one\n\n  two');
    });

    it('should keep one horizontal rule when backspace joins two', () => {
      const result = editAfter('one\n\n---\n\n---\n\ntwo', 'two', tf => {
        tf.move({ distance: 4, reverse: true });
        tf.deleteBackward();
      });

      expect(result).toEqual('one\n\n- - -\n\ntwo');
    });

    it('should not freeze when backspace is pressed before an item with a code block', () => {
      const markdown = '1. one\n2. two\n\n   ```\n   code\n   ```\n3. three';
      const result = editAfter(markdown, 'two', tf => {
        tf.move({ distance: 3, reverse: true });
        runInNewContext('backspace()', { backspace: () => tf.deleteBackward() }, { timeout: 4000 });
      });

      expect(result).toEqual('1. one\n\ntwo\n\n1. ```\n   code\n   ```\n2. three');
    });

    it('should move a new item out of the list when backspace is pressed', () => {
      const result = editAfter('* one\n\n  ```\n  code\n  ```', 'one', tf => {
        tf.insertBreak();
        tf.deleteBackward();
        tf.insertText('new');
      });

      expect(result).toEqual('* one\n\nnew\n\n* ```\n  code\n  ```');
    });

    it('should not move an item out of a quote when backspace is pressed', () => {
      const result = editAfter('* one\n\n  > * two\n  > * three\n  > * four', 'three', tf => {
        tf.move({ distance: 5, reverse: true });
        tf.deleteBackward();
      });

      expect(result).toEqual('* one\n\n  > * two\n  >\n  > three\n  >\n  > * four');
    });

    it('should join the next block of an item when delete is pressed at the end', () => {
      const result = editAfter('* one\n\n  > two\n  >\n  > three', 'one', tf => tf.deleteForward());

      expect(result).toEqual('* onetwo\n\n  > three');
    });

    it('should keep the order of nested items when delete is pressed before a list', () => {
      const markdown = 'one\n\n* two\n  * three\n\n    > quote\n  * four';
      const result = editAfter(markdown, 'one', tf => tf.deleteForward());

      expect(result).toEqual('onetwo\n\n* three\n\n  > quote\n* four');
    });

    it('should keep the block after a list when undo restores a deleted block', () => {
      const result = editAfter('* one\n* two\n\n> quote', 'two', tf => {
        const codeBlock = { type: 'shortcode', isVoid: true, data: {}, children: [{ text: '' }] };
        tf.move({ distance: 3, reverse: true });
        tf.withNewBatch(() => tf.insertNodes(codeBlock));
        [1, 2, 3].forEach(() => tf.withNewBatch(() => tf.deleteBackward()));
        [1, 2, 3, 4].forEach(() => tf.undo());
      });

      expect(result).toEqual('* one\n* two\n\n> quote');
    });

    it('should keep the block after two lists when tab is undone and done again', () => {
      const result = editAfter('* one\n* two\n\n- three\n- four\n\n> quote', 'four', tf => {
        tf.withNewBatch(() => tf.tab({ reverse: false }));
        tf.undo();
        tf.redo();
      });

      expect(result).toEqual('* one\n* two\n* three\n\n  * four\n\n> quote');
    });

    it('should keep the text after a link when typing is undone and done again', () => {
      const result = editAfter('[one](url) two', ' two', tf => {
        tf.insertText('!');
        tf.undo();
        tf.redo();
      });

      expect(result).toEqual('[one](url) two!');
    });

    it('should keep bold text with two links together when the paragraph is edited', () => {
      const result = editAfter('**[one](url)[two](url)** three', ' three', tf =>
        tf.insertText('!'),
      );

      expect(result).toEqual('**[one](url)[two](url)** three!');
    });

    it('should keep the links when the whole text becomes code', () => {
      const result = editAfter('[one](url)[two](url) three', ' three', tf => {
        tf.select([]);
        tf.toggleMark('code');
      });

      expect(result).toEqual('[`one`](url)[`two`](url)` three`');
    });

    it('should keep the cursor after a link when tab is undone', () => {
      const result = editAfter('* one\n* [two](url) three', ' three', tf => {
        tf.withNewBatch(() => tf.tab({ reverse: false }));
        tf.withNewBatch(() => tf.insertText('!'));
        tf.undo();
        tf.undo();
        tf.insertText('?');
      });

      expect(result).toEqual('* one\n* [two](url) three?');
    });

    it.each(['**one**', '[one](url)'])('should add an empty item before %s', text => {
      const result = editAfter(`* ${text}`, 'one', tf => {
        tf.move({ distance: 3, reverse: true });
        tf.insertBreak();
        tf.move({ reverse: true });
        tf.insertText('new');
      });

      expect(result).toEqual(`* new\n* ${text}`);
    });

    it('should start a new item when enter is pressed in an empty paragraph', () => {
      const result = editAfter('* one\n\n  two\n\n  > quote', 'two', tf => {
        tf.insertBreak();
        tf.insertBreak();
        tf.insertText('new');
      });

      expect(result).toEqual('* one\n\n  two\n* new\n\n  > quote');
    });

    it('should not move an item when enter is pressed in an empty table cell', () => {
      const markdown = '* one\n\n  * two\n\n    | three |\n    | ----- |\n    | four  |';
      const result = editAfter(markdown, 'four', tf => {
        tf.deleteBackward('word');
        tf.insertBreak();
      });

      expect(result).toMatch(/^\* one\n\n {2}\* two\n\n {4}\| three \|/);
    });

    it('should keep the text of a table when the list button is pressed', () => {
      const result = editAfter('one\n\n| two |\n| --- |\n| three |\n\nfour', 'one', tf => {
        tf.select([]);
        tf.ul.toggle();
      });

      expect(result).toEqual('* one\n* twothree\n* four');
    });

    it('should keep the other blocks of an item when a list is pasted into its last block', () => {
      const list = markdownToSlate('* three\n* four', { editorComponents: Map() });
      const result = editAfter('* > one\n\n  two', 'two', tf => tf.insertFragment(list));

      expect(result).toEqual('* > one\n\n  twothree\n\n  four');
    });

    it('should keep the next block when a nested list is pasted into an empty item', () => {
      const list = markdownToSlate('* three\n  * four', { editorComponents: Map() });
      const result = editAfter('* one\n\n  two', 'one', tf => {
        tf.insertBreak();
        tf.insertFragment(list);
      });

      expect(result).toEqual('* one\n* three\n\n  * four\n\n  two');
    });

    it('should not split a pasted table cell with a link', () => {
      const table = markdownToSlate('| [two](url) three | four |\n| --- | --- |', {
        editorComponents: Map(),
      });
      const result = editAfter('* one', 'one', tf => tf.insertFragment(table));

      expect(result).toEqual('* one[two](url) three\n* four');
    });

    it('should paste an item with a table as text', () => {
      const item = {
        type: 'li',
        children: [
          { type: 'lic', children: [{ text: 'new' }] },
          {
            type: 'table',
            children: [
              {
                type: 'table-row',
                children: [{ type: 'table-cell', children: [{ text: 'cell' }] }],
              },
            ],
          },
        ],
      };
      const result = editAfter('one', 'one', tf =>
        tf.insertFragment([{ type: 'ul', children: [item] }]),
      );

      expect(result).toEqual('one\n\n* new\n\n  cell');
    });
  });

  describe('mergeMediaConfig', () => {
    it('should copy editor media settings to image component', () => {
      const editorComponents = Map({
        image: {
          id: 'image',
          label: 'Image',
          type: 'shortcode',
          icon: 'exclamation-triangle',
          widget: 'object',
          pattern: {},
          fields: fromJS([
            {
              label: 'Image',
              name: 'image',
              widget: 'image',
              media_library: { allow_multiple: false },
            },
            { label: 'Alt Text', name: 'alt' },
            { label: 'Title', name: 'title' },
          ]),
        },
      });

      const field = fromJS({
        label: 'Body',
        name: 'body',
        widget: 'markdown',
        media_folder: '/{{media_folder}}/posts/images/widget/body',
        public_folder: '{{public_folder}}/posts/images/widget/body',
        media_library: { config: { max_file_size: 1234 } },
      });

      mergeMediaConfig(editorComponents, field);

      expect(editorComponents.get('image').fields).toEqual(
        fromJS([
          {
            label: 'Image',
            name: 'image',
            widget: 'image',
            media_library: { allow_multiple: false, config: { max_file_size: 1234 } },
            media_folder: '/{{media_folder}}/posts/images/widget/body',
            public_folder: '{{public_folder}}/posts/images/widget/body',
          },
          { label: 'Alt Text', name: 'alt' },
          { label: 'Title', name: 'title' },
        ]),
      );
    });
  });
});
