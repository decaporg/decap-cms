/* eslint-disable react/prop-types */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { css } from '@emotion/react';
import { fromJS } from 'immutable';
import omit from 'lodash/omit';
import uniqueId from 'lodash/uniqueId';
import { ReactEditor, useSlate } from 'slate-react';
import { Range, Transforms } from 'slate';

import { getEditorControl, getEditorComponents } from '../index';
import { useEditorContext } from '../editorContext';

function Shortcode(props) {
  const editor = useSlate();
  const { element, dataKey = 'shortcodeData', children } = props;
  const editorContext = useEditorContext();
  const EditorControl = editorContext?.editorControl ?? getEditorControl();
  const editorComponents = editorContext?.editorComponents ?? getEditorComponents();
  const fieldsErrors = editorContext?.fieldsErrors;
  const onValidateObject = editorContext?.onValidateObject;
  const clearFieldErrors = editorContext?.clearFieldErrors;
  const parentIds = editorContext?.parentIds;
  const registerShortcodeControl = editorContext?.registerShortcodeControl;
  const unregisterShortcodeControl = editorContext?.unregisterShortcodeControl;
  const plugin = editorComponents.get(element.data.shortcode);
  const fieldKeys = ['id', 'fromBlock', 'toBlock', 'toPreview', 'pattern', 'icon'];

  const field = useMemo(() => fromJS(omit(plugin, fieldKeys)), [plugin]);
  const [value, setValue] = useState(fromJS(element.data[dataKey]));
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

  const handleChange = useCallback(
    (fieldName, value, metadata) => {
      const path = ReactEditor.findPath(editor, element);
      const newProperties = {
        data: {
          ...element.data,
          [dataKey]: value.toJS(),
          metadata,
        },
      };
      Transforms.setNodes(editor, newProperties, {
        at: path,
      });
      setValue(value);
    },
    [editor, element, dataKey],
  );

  function handleFocus() {
    const path = ReactEditor.findPath(editor, element);
    Transforms.select(editor, path);
  }

  const path = ReactEditor.findPath(editor, element);
  const isSelected =
    editor.selection &&
    path &&
    Range.isRange(editor.selection) &&
    Range.includes(editor.selection, path);

  return (
    !field.isEmpty() && (
      <div onClick={handleFocus} onFocus={handleFocus}>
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
          isNewEditorComponent={element.data.shortcodeNew}
          isSelected={isSelected}
        />
        {children}
      </div>
    )
  );
}

export default Shortcode;
