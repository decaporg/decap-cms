import { describe, expect, it, vi } from 'vitest';

import RichtextControl from '@/widgets/richtext/RichtextControl';

function control(value: string | undefined) {
  const onChange = vi.fn();
  const instance = new RichtextControl({ field: {}, value, onChange } as any);
  return { change: instance.handleVisualChange, onChange };
}

// decaporg #8099 and e5e776111
describe('RichtextControl changes from the visual editor', () => {
  it.each([
    ['the trailing newline', 'Body text\n'],
    ['the line break after the front matter', '\nBody text\n'],
  ])('ignores a change that only drops %s of the stored value', (_, stored) => {
    const { change, onChange } = control(stored);
    change('Body text');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('keeps the line breaks around the stored value on a content change', () => {
    const { change, onChange } = control('\nBody text\n');
    change('Body text, edited');
    expect(onChange).toHaveBeenCalledWith('\nBody text, edited\n');
  });

  it('gives back the saved value when an edit is undone', () => {
    const { change, onChange } = control('\nBody text, edited\n');
    change('Body text');
    expect(onChange).toHaveBeenCalledWith('\nBody text\n');
  });

  it('passes on clearing the field', () => {
    const { change, onChange } = control('Body text\n');
    change('');
    expect(onChange).toHaveBeenCalledWith('');
  });

  it('adds nothing to a field that had no value', () => {
    const { change, onChange } = control(undefined);
    change('New');
    expect(onChange).toHaveBeenCalledWith('New');
  });

  it('ignores the empty output of an untouched empty field', () => {
    const { change, onChange } = control(undefined);
    change('');
    expect(onChange).not.toHaveBeenCalled();
  });
});
