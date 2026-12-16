import { useState } from 'react';
import styled from '@emotion/styled';
import { fromJS } from 'immutable';
import omit from 'lodash/omit';
import { css } from '@emotion/react';
import { Range, setNodes } from 'slate';
import { zIndex } from 'decap-cms-ui-default';
import {
  ParagraphPlugin,
  PlateElement,
  useEditorRef,
  useEditorSelection,
  useEditorSelector,
} from 'platejs/react';

import { useEditorContext } from '../../editorContext';

const StyledDiv = styled.div``;

function InsertionPoint(props) {
  return (
    <div
      css={css`
        height: 32px;
        cursor: text;
        position: relative;
        z-index: ${zIndex.zIndex1};
        margin-top: -16px;
      `}
      {...props}
    />
  );
}

function ShortcodeElement(props) {
  const editor = useEditorRef();
  const { attributes, element, dataKey = 'shortcodeData', children } = props;
  const { editorControl: EditorControl, editorComponents } = useEditorContext();
  const plugin = editorComponents.get(element.data.shortcode);
  const fieldKeys = ['id', 'fromBlock', 'toBlock', 'toPreview', 'pattern', 'icon'];

  const field = fromJS(omit(plugin, fieldKeys));
  const [value, setValue] = useState(fromJS(element?.data[dataKey] ?? { id: '' }));

  // The `path` prop only changes when this element changes, not when blocks
  // before it are added or removed, so it can point at another node. Look the
  // path up from the editor each time it is used instead (#8124).
  function findCurrentPath() {
    return editor.api.findPath(element);
  }

  const selection = useEditorSelection();
  const path = findCurrentPath();
  const isSelected =
    selection && path && Range.isRange(selection) && Range.includes(selection, path);
  // Path and document must come from the same editor snapshot (#8124).
  const { insertBefore, insertAfter } = useEditorSelector(
    editor => {
      const index = editor.api.findPath(element)?.[0];
      const nextBlock = index === undefined ? undefined : editor.children[index + 1];
      return { insertBefore: index === 0, insertAfter: !nextBlock || editor.isVoid(nextBlock) };
    },
    [element],
    { equalityFn: (a, b) => a.insertBefore === b.insertBefore && a.insertAfter === b.insertAfter },
  );

  function handleChange(fieldName, value, metadata) {
    const at = findCurrentPath();
    if (!at) return;
    const newProperties = {
      data: {
        ...element.data,
        [dataKey]: value.toJS(),
        metadata,
      },
    };
    setNodes(editor, newProperties, { at });
    setValue(value);
  }

  function handleInsertBefore() {
    const at = findCurrentPath();
    if (!at) return;
    editor.tf.insertNodes(
      { type: ParagraphPlugin.key, children: [{ text: '' }] },
      { at, select: true },
    );
  }

  function handleInsertAfter(e) {
    e.preventDefault();
    e.stopPropagation();

    editor.tf.insertNodes(
      { type: ParagraphPlugin.key, children: [{ text: '' }] },
      { select: true },
    );
  }

  return (
    <PlateElement asChild {...props}>
      {insertBefore && <InsertionPoint onClick={handleInsertBefore} />}
      <StyledDiv {...attributes} contentEditable={false}>
        <EditorControl
          css={css`
            margin-top: 0;
            margin-bottom: 16px;

            &:first-of-type {
              margin-top: 0;
            }
          `}
          value={value}
          field={field}
          onChange={handleChange}
          isEditorComponent={true}
          onValidateObject={() => {}}
          isNewEditorComponent={element.data?.shortcodeNew}
          isSelected={isSelected}
        />
        {children}
      </StyledDiv>
      {insertAfter && <InsertionPoint onClick={handleInsertAfter} />}
    </PlateElement>
  );
}

export default ShortcodeElement;
