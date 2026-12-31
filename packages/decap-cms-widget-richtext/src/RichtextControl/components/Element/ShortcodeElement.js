import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import styled from '@emotion/styled';
import { fromJS } from 'immutable';
import omit from 'lodash/omit';
import uniqueId from 'lodash/uniqueId';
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
  const {
    editorControl: EditorControl,
    editorComponents,
    fieldsErrors,
    onValidateObject,
    clearFieldErrors,
    parentIds,
    registerShortcodeControl,
    unregisterShortcodeControl,
  } = useEditorContext();
  const plugin = editorComponents.get(element.data.shortcode);
  const fieldKeys = ['id', 'fromBlock', 'toBlock', 'toPreview', 'pattern', 'icon'];

  const field = useMemo(() => fromJS(omit(plugin, fieldKeys)), [plugin]);
  const [value, setValue] = useState(fromJS(element?.data[dataKey] ?? { id: '' }));
  const shortcodeKey = useMemo(() => uniqueId('shortcode-'), []);
  const controlRef = useRef(null);
  const reportedErrorIdsRef = useRef(new Set());
  const clearFieldErrorsRef = useRef(clearFieldErrors);
  clearFieldErrorsRef.current = clearFieldErrors;

  const handleControlRef = useCallback(
    control => {
      if (!control) return;
      controlRef.current = control;
      registerShortcodeControl?.(shortcodeKey, control);
    },
    [registerShortcodeControl, shortcodeKey],
  );

  const handleValidate = useCallback(
    (uniqueFieldId, errors) => {
      if (errors?.length > 0) {
        reportedErrorIdsRef.current.add(uniqueFieldId);
      } else {
        reportedErrorIdsRef.current.delete(uniqueFieldId);
      }
      onValidateObject?.(uniqueFieldId, errors);
    },
    [onValidateObject],
  );

  const handleClearFieldErrors = useCallback(uniqueFieldId => {
    reportedErrorIdsRef.current.delete(uniqueFieldId);
    clearFieldErrorsRef.current?.(uniqueFieldId);
  }, []);

  useEffect(() => {
    if (controlRef.current) {
      registerShortcodeControl?.(shortcodeKey, controlRef.current);
    }
    return () => {
      unregisterShortcodeControl?.(shortcodeKey);
      const clear = clearFieldErrorsRef.current;
      if (clear) {
        reportedErrorIdsRef.current.forEach(fieldId => {
          clear(fieldId);
        });
      }
      reportedErrorIdsRef.current.clear();
    };
  }, [registerShortcodeControl, unregisterShortcodeControl, shortcodeKey]);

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
  // Each selector reads the path and the document from the same editor snapshot (#8124).
  const insertBefore = useEditorSelector(
    editor => editor.api.findPath(element)?.[0] === 0,
    [element],
  );
  const insertAfter = useEditorSelector(
    editor => {
      const index = editor.api.findPath(element)?.[0];
      const nextBlock = index === undefined ? undefined : editor.children[index + 1];
      return !nextBlock || editor.isVoid(nextBlock);
    },
    [element],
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
          onValidate={handleValidate}
          fieldsErrors={fieldsErrors}
          parentIds={parentIds}
          controlRef={handleControlRef}
          {...(clearFieldErrors ? { clearFieldErrors: handleClearFieldErrors } : {})}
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
