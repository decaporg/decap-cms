/**
 * Whether a keydown belongs to an IME that is still composing text, as when
 * typing Korean, Japanese or Chinese. Enter then confirms the composition and
 * Escape cancels it, so the key should not reach our own shortcuts.
 *
 * Safari sends the keydown that ends a composition after `compositionend`, when
 * `isComposing` is already false. `keyCode` 229 still identifies it.
 */
export function isImeKeyDown(event) {
  return event.nativeEvent.isComposing || event.keyCode === 229;
}
