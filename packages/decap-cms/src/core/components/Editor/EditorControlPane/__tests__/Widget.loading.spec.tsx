import { fireEvent, render, screen } from '@testing-library/react';
import React, { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import Widget from '@/core/components/Editor/EditorControlPane/Widget';
import { DecapCmsWidgetString } from '@/widgets/string/index';

describe('Widget while an asset is loading', () => {
  // An image anywhere in the entry that is slow to load used to freeze every
  // control: the typed value never came back down, so the input reverted and
  // the next keystroke started from the old text.
  it('keeps what is typed', () => {
    function Control() {
      const [value, setValue] = useState('Hel');
      const props = {
        controlComponent: DecapCmsWidgetString.controlComponent,
        value,
        onChange: setValue,
        field: { name: 'title', widget: 'string' },
        isLoadingAsset: true,
        classNameWrapper: '',
        uniqueFieldId: 'title-field-1',
        setActiveStyle: vi.fn(),
        setInactiveStyle: vi.fn(),
        t: (key: string) => key,
      } as unknown as React.ComponentProps<typeof Widget>;
      return <Widget {...props} />;
    }
    render(<Control />);
    const input = screen.getByRole('textbox');

    fireEvent.change(input, { target: { value: 'Hell' } });

    expect(input).toHaveValue('Hell');
  });
});
