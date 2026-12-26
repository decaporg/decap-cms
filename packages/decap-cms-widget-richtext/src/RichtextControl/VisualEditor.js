import { useEffect } from 'react';
import { KEYS } from 'platejs';
import { usePlateEditor, Plate, ParagraphPlugin, PlateLeaf } from 'platejs/react';
import {
  BoldPlugin,
  ItalicPlugin,
  StrikethroughPlugin,
  CodePlugin,
  HeadingPlugin,
} from '@platejs/basic-nodes/react';
import { LinkPlugin } from '@platejs/link/react';
import { ClassNames, css } from '@emotion/react';
import { fonts, lengths, zIndex } from 'decap-cms-ui-default';
import { fromJS } from 'immutable';

import { editorContainerStyles, EditorControlBar, editorStyleVars } from '../styles';
import { markdownToSlate, slateToMarkdown } from '../serializers';
import Editor from './components/Editor';
import Toolbar from './components/Toolbar';
import ParagraphElement from './components/Element/ParagraphElement';
import withProps from './withProps';
import CodeLeaf from './components/Leaf/CodeLeaf';
import HeadingElement from './components/Element/HeadingElement';
import ListElement from './components/Element/ListElement';
import BlockquoteElement from './components/Element/BlockquoteElement';
import LinkElement from './components/Element/LinkElement';
import ImageElement from './components/Element/ImageElement';
import ExtendedBlockquotePlugin from './plugins/ExtendedBlockquotePlugin';
import ImagePlugin from './plugins/ImagePlugin';
import ListPlugin from './plugins/ListPlugin';
import BreakPlugin from './plugins/BreakPlugin';
import ShortcodePlugin from './plugins/ShortcodePlugin';
import { TablePlugin, TableRowPlugin, TableCellPlugin } from './plugins/TablePlugin';
import ThematicBreakPlugin from './plugins/ThematicBreakPlugin';
import defaultEmptyBlock from './defaultEmptyBlock';
import { mergeMediaConfig } from './mergeMediaConfig';
import filterInlineEditorComponents from '../filterInlineEditorComponents';
import { handleLinkClick } from './linkHandler';
import { handlePasteHtml } from './pasteHandler';

function editorStyles({ minimal }) {
  return css`
    position: relative;
    font-family: ${fonts.primary};
    min-height: ${minimal ? 'auto' : lengths.richTextEditorMinHeight};
    margin-top: -${editorStyleVars.stickyDistanceBottom};
    padding: 0;
    display: flex;
    flex-direction: column;
    z-index: ${zIndex.zIndex100};
    white-space: pre-wrap;
  `;
}

const emptyValue = [defaultEmptyBlock()];

export default function VisualEditor(props) {
  const {
    t,
    field,
    className,
    isDisabled,
    isEditorComponent,
    onMode,
    isShowModeToggle,
    onChange,
    getEditorComponents,
    getAsset,
  } = props;

  let editorComponents = filterInlineEditorComponents(getEditorComponents());
  const codeBlockComponent = fromJS(editorComponents.find(({ type }) => type === 'code-block'));

  editorComponents =
    codeBlockComponent || editorComponents.has('code-block')
      ? editorComponents
      : editorComponents.set('code-block', { label: 'Code Block', type: 'code-block' });

  mergeMediaConfig(editorComponents, field);

  function handleToggleMode() {
    onMode('raw');
  }

  function handleChange({ value }) {
    const mdValue = slateToMarkdown(
      value,
      { voidCodeBlock: !!codeBlockComponent },
      editorComponents,
    );
    onChange(mdValue);
  }

  function handlePaste(event) {
    handlePasteHtml({ event, editor, isDisabled });
  }

  const initialValue = props.value
    ? markdownToSlate(props.value, { editorComponents, voidCodeBlock: !!codeBlockComponent })
    : emptyValue;

  const editor = usePlateEditor({
    override: {
      components: {
        [BoldPlugin.key]: withProps(PlateLeaf, { as: 'b' }),
        [CodePlugin.key]: CodeLeaf,
        [ItalicPlugin.key]: withProps(PlateLeaf, { as: 'em' }),
        [StrikethroughPlugin.key]: withProps(PlateLeaf, { as: 's' }),
        [ParagraphPlugin.key]: withProps(ParagraphElement, { as: 'p' }),
        [KEYS.h1]: withProps(HeadingElement, { variant: 'h1' }),
        [KEYS.h2]: withProps(HeadingElement, { variant: 'h2' }),
        [KEYS.h3]: withProps(HeadingElement, { variant: 'h3' }),
        [KEYS.h4]: withProps(HeadingElement, { variant: 'h4' }),
        [KEYS.h5]: withProps(HeadingElement, { variant: 'h5' }),
        [KEYS.h6]: withProps(HeadingElement, { variant: 'h6' }),
        ['ul']: withProps(ListElement, { variant: 'ul' }),
        ['ol']: withProps(ListElement, { variant: 'ol' }),
        ['li']: withProps(ListElement, { variant: 'li' }),
        ['blockquote']: BlockquoteElement,
        ['image']: withProps(ImageElement, { getAsset, field }),
      },
      plugins: Object.fromEntries(
        [KEYS.h1, KEYS.h2, KEYS.h3, KEYS.h4, KEYS.h5, KEYS.h6].map(key => [
          key,
          { rules: { delete: { start: 'default' } } },
        ]),
      ),
    },
    plugins: [
      ParagraphPlugin,
      HeadingPlugin.configure({
        shortcuts: {
          h1: { keys: 'mod+1', handler: () => editor.tf.toggleBlock('h1') },
          h2: { keys: 'mod+2', handler: () => editor.tf.toggleBlock('h2') },
          h3: { keys: 'mod+3', handler: () => editor.tf.toggleBlock('h3') },
          h4: { keys: 'mod+4', handler: () => editor.tf.toggleBlock('h4') },
          h5: { keys: 'mod+5', handler: () => editor.tf.toggleBlock('h5') },
          h6: { keys: 'mod+6', handler: () => editor.tf.toggleBlock('h6') },
        },
      }),
      BoldPlugin,
      ItalicPlugin,
      StrikethroughPlugin.configure({
        shortcuts: { toggle: { keys: 'mod+shift+s' } },
      }),
      CodePlugin.configure({
        shortcuts: { toggle: { keys: 'mod+shift+c' } },
      }),
      ListPlugin,
      BreakPlugin,
      ImagePlugin,
      LinkPlugin.configure({
        node: { component: LinkElement },
        shortcuts: {
          toggleLink: {
            keys: 'mod+k',
            handler: () => {
              handleLinkClick({ editor, t });
            },
          },
        },
      }),
      ExtendedBlockquotePlugin.configure({
        node: { component: BlockquoteElement },
      }),
      ShortcodePlugin,
      TablePlugin,
      TableRowPlugin,
      TableCellPlugin,
      ThematicBreakPlugin,
    ],
    value: initialValue,
  });

  useEffect(() => {
    if (props.pendingFocus) {
      editor.tf.focus({ edge: 'endEditor' });
      props.pendingFocus();
    }
  }, [props.pendingFocus]);

  // When the DOM caret sits outside Slate's text nodes, slate-react re-applies
  // its own selection to the DOM. With focus in a text field inside a void
  // shortcode (the code block's CodeMirror, a string field of a custom
  // component), that caret is the field's, and Slate moves the document
  // selection onto the void's spacer. Older Chromium (Electron 106 in our
  // Cypress runs) then resets the field's caret to the start, so typed text
  // comes out reversed or is dropped. The field owns its selection, so these
  // selectionchange events are kept from Slate. A capture listener on window
  // runs before Slate's listener on document.
  useEffect(() => {
    function shieldFieldSelection(event) {
      const active = document.activeElement;
      if (
        (active instanceof HTMLTextAreaElement || active instanceof HTMLInputElement) &&
        active.closest('[contenteditable="false"]') &&
        active.closest('[data-slate-editor]') === editor.api.toDOMNode(editor)
      ) {
        event.stopImmediatePropagation();
      }
    }

    window.addEventListener('selectionchange', shieldFieldSelection, true);
    return () => window.removeEventListener('selectionchange', shieldFieldSelection, true);
  }, [editor]);

  return (
    <ClassNames>
      {({ css, cx }) => (
        <div
          className={cx(
            className,
            css`
              ${editorContainerStyles}
            `,
          )}
        >
          <Plate editor={editor} onChange={handleChange}>
            <EditorControlBar>
              <Toolbar
                onToggleMode={handleToggleMode}
                buttons={field.get('buttons')}
                editorComponents={editorComponents}
                allowedEditorComponents={field.get('editor_components')}
                isShowModeToggle={isShowModeToggle}
                isEditorComponent={isEditorComponent}
                t={t}
                disabled={isDisabled}
              />
            </EditorControlBar>
            <div css={editorStyles({ minimal: field.get('minimal') })}>
              <Editor isDisabled={isDisabled} onPaste={handlePaste} />
            </div>
          </Plate>
        </div>
      )}
    </ClassNames>
  );
}
