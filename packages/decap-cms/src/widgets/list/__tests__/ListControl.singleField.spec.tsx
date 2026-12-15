import { fireEvent, render } from '@testing-library/react';
import React, { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import ListControl from '@/widgets/list/ListControl';

/**
 * Stands in for EditorControl wrapping a widget that stores an object, such as
 * the code widget's `{ code, lang }`: each change is applied on top of the
 * current value prop.
 */
function ObjectValueControl({ value, onChange, field }: any) {
  return (
    <div>
      <button onClick={() => onChange(field, { ...value, code: 'echo hi' })}>Set code</button>
      <button onClick={() => onChange(field, { ...value, lang: 'shell' })}>Set lang</button>
    </div>
  );
}

// decaporg #8066
describe('list with a single field whose value is an object', () => {
  const field = {
    name: 'terminal',
    label: 'Terminal',
    collapsed: false,
    field: { name: 'code_snippet', label: 'Code Snippet', widget: 'code' },
  };

  it('keeps both keys when they are changed one after the other', () => {
    const onChange = vi.fn();
    function ControlledList() {
      const [value, setValue] = useState<unknown[]>([{}]);
      const props: any = {
        field,
        value,
        onChange: (next: unknown[]) => {
          onChange(next);
          setValue(next);
        },
        validate: vi.fn(),
        classNameWrapper: 'list-control',
        setActiveStyle: vi.fn(),
        setInactiveStyle: vi.fn(),
        editorControl: ObjectValueControl,
        resolveWidget: vi.fn(),
        onValidateObject: vi.fn(),
        clearFieldErrors: vi.fn(),
        fieldsErrors: {},
        entry: { path: 'pages/index.md' },
        forID: 'terminal',
        t: (key: string) => key,
      };
      return <ListControl {...props} />;
    }
    const { getByText } = render(<ControlledList />);

    fireEvent.click(getByText('Set code'));
    fireEvent.click(getByText('Set lang'));

    expect(onChange).toHaveBeenLastCalledWith([{ code: 'echo hi', lang: 'shell' }]);
  });
});
