import { createContext, useContext, useMemo } from 'react';

const EditorContext = createContext(null);

export function useEditorContext() {
  return useContext(EditorContext);
}

export function EditorProvider({
  children,
  editorControl,
  editorComponents,
  fieldsErrors,
  onValidateObject,
  clearFieldErrors,
  parentIds,
  registerShortcodeControl,
  unregisterShortcodeControl,
}) {
  const value = useMemo(
    () => ({
      editorControl,
      editorComponents,
      fieldsErrors,
      onValidateObject,
      clearFieldErrors,
      parentIds,
      registerShortcodeControl,
      unregisterShortcodeControl,
    }),
    [
      editorControl,
      editorComponents,
      fieldsErrors,
      onValidateObject,
      clearFieldErrors,
      parentIds,
      registerShortcodeControl,
      unregisterShortcodeControl,
    ],
  );
  return <EditorContext.Provider value={value}>{children}</EditorContext.Provider>;
}
