// jsdom never loads the iframe, so render its content in place.
vi.mock('react-frame-component', () => ({
  default: ({ children }: { children?: React.ReactNode }) => <div data-testid="frame">{children}</div>,
  FrameContextConsumer: ({ children }: { children: (context: unknown) => React.ReactNode }) =>
    children({ document, window }),
}));

import { render, screen } from '@testing-library/react';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';

import { PreviewPane } from '@/core/components/Editor/EditorPreviewPane/EditorPreviewPane';
import { FOLDER } from '@/core/constants/collectionTypes';
import { I18n } from '@/core/i18n';
import { registerPreviewTemplate, registerWidget } from '@/core/lib/registry';
import { ScrollSync } from '@/ui';

import type { CmsCollectionState, CmsEntry } from '@/lib/util/index';

const longText = 'https://example.com/a/very/long/address/that/does/not/fit/in/fifty/characters';
const fields = [
  { name: 'title', widget: 'string', label: 'Title' },
  { name: 'link', widget: 'string', label: 'Link' },
];

registerWidget({
  name: 'string',
  controlComponent: () => null,
  previewComponent: ({ value }: { value?: React.ReactNode }) => <>{value}</>,
});

function renderedPreview(collectionName: string, link = longText) {
  render(
    <I18n locale="en" messages={{}}>
      <ScrollSync>
        <PreviewPane
          fields={fields}
          entry={{ slug: 'entry-1', data: { title: 'Hello', link } } as unknown as CmsEntry}
          collection={{ type: FOLDER, name: collectionName, fields } as unknown as CmsCollectionState}
          fieldsMetaData={{}}
          getAsset={() => ({ url: '', path: '' })}
          config={{} as any}
          state={{ collections: {}, config: {}, integrations: {}, entries: {}, mediaLibrary: {} }}
          isLoadingAsset={false}
          boundGetAsset={() => undefined}
        />
      </ScrollSync>
    </I18n>,
  );
  return screen.getByTestId('frame').textContent;
}

describe('PreviewPane default preview', () => {
  it('shows the title and labelled text', () => {
    expect(renderedPreview('default-text', 'short')).toBe('HelloLink: short');
  });

  // decaporg #8091
  it('labels long text too', () => {
    expect(renderedPreview('default-long-text')).toBe(`HelloLink: ${longText}`);
  });

  it('adds no label when the collection has its own preview template', () => {
    registerPreviewTemplate(
      'custom-template',
      ({ widgetFor }: { widgetFor: (name: string) => React.ReactNode }) => <>{widgetFor('link')}</>,
    );
    expect(renderedPreview('custom-template', 'short')).toBe('short');
  });
});
