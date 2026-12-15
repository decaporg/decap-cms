// See EditorControlPane.localeActions.spec.tsx for why this comes first.
import '@/core/lib/validateConfig';

// Stands in for a widget that only reads its value on mount, as richtext does.
vi.mock('../EditorControl', async () => {
  const React = await import('react');
  return {
    default: ({ field, value }: { field: { name: string }, value?: string }) =>
      React.createElement('input', { 'aria-label': field.name, defaultValue: value ?? '' }),
  };
});

import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import React, { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import ControlPane from '@/core/components/Editor/EditorControlPane/EditorControlPane';
import { registerLocaleAction, unregisterLocaleAction } from '@/core/lib/registry';

import type { CmsCollectionState, CmsEntry, CmsEntryField, CmsLocaleActionRenderProps } from '@/lib/util/index';

const fields = [{ name: 'body', widget: 'richtext', i18n: 'translate' }] as unknown as CmsEntryField[];
const collection = {
  name: 'posts',
  type: 'folder_based_collection',
  fields,
  i18n: { structure: 'multiple_folders', locales: ['en', 'fr'], default_locale: 'en' },
} as unknown as CmsCollectionState;

// decaporg #8064
describe('EditorControlPane filling in a field for the open locale', () => {
  afterEach(() => unregisterLocaleAction('test-fill'));

  it('shows the new value in a widget that only reads its value on mount', async () => {
    let action: CmsLocaleActionRenderProps | undefined;
    registerLocaleAction({
      name: 'test-fill',
      render: props => {
        action = props;
        return null;
      },
    });

    function Pane() {
      const [french, setFrench] = useState('ancien');
      const entry = {
        slug: 'my-post',
        collection: 'posts',
        data: { body: 'Hello' },
        i18n: { fr: { data: { body: french } } },
        meta: {},
      } as unknown as CmsEntry;
      return (
        <ControlPane
          collection={collection}
          entry={entry}
          fields={fields}
          fieldsMetaData={{}}
          fieldsErrors={{}}
          onChange={(_field: unknown, value: unknown) => setFrench(value as string)}
          onValidate={vi.fn()}
          locale="fr"
          t={(key: string) => key}
        />
      );
    }
    render(<Pane />);
    const input = screen.getByLabelText('body');
    expect(input).toHaveValue('ancien');

    // Typing must not remount the control: it would lose focus on every key.
    fireEvent.change(input, { target: { value: 'ancien!' } });
    expect(screen.getByLabelText('body')).toBe(input);

    React.act(() => action!.applyValue('body', 'nouveau'));

    await waitFor(() => expect(screen.getByLabelText('body')).toHaveValue('nouveau'));
  });
});
