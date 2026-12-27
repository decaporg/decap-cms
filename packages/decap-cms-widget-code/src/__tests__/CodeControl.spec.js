import { createRef } from 'react';
import { fromJS, Map } from 'immutable';
import { act, render } from '@testing-library/react';

import CodeControl from '../CodeControl';

jest.mock('react-codemirror2', () => ({
  UnControlled: ({ value }) => <textarea data-testid="code-editor" value={value ?? ''} readOnly />,
}));

function props(overrides = {}) {
  return {
    field: Map(),
    forID: 'code',
    classNameWrapper: '',
    widget: { codeMirrorConfig: {} },
    onChange: jest.fn(),
    setActiveStyle: jest.fn(),
    setInactiveStyle: jest.fn(),
    ...overrides,
  };
}

describe('CodeControl legacy string values', () => {
  it('renders existing text when a Markdown field becomes a map-output code field without saving on mount', () => {
    const initial = '<p>Existing content</p>';
    const controlProps = props({ value: initial });
    const ref = createRef();
    const { getByTestId } = render(<CodeControl ref={ref} {...controlProps} />);

    expect(getByTestId('code-editor')).toHaveValue(initial);
    expect(controlProps.onChange).not.toHaveBeenCalled();
    expect(ref.current.toValue('lang', 'html')).toEqual(Map({ code: initial, lang: 'html' }));
    const cursor = { line: 0, ch: 0 };
    const selections = [{ anchor: cursor, head: cursor }];
    ref.current.cm = {
      doc: {
        getCursor: () => cursor,
        listSelections: () => selections,
      },
    };
    act(() => ref.current.handleChange('edited'));
    expect(controlProps.onChange).toHaveBeenCalledTimes(1);
    expect(controlProps.onChange).toHaveBeenCalledWith(Map({ code: 'edited' }), {
      cursor,
      selections,
    });
  });

  it('preserves legacy content and honors custom map keys and the configured default language', () => {
    const control = new CodeControl(
      props({
        field: fromJS({ keys: { code: 'body', lang: 'language' }, default_language: 'html' }),
        value: 'legacy text',
      }),
    );

    expect(control.state.lastKnownValue).toBe('legacy text');
    expect(control.getInitialLang()).toBe('html');
    expect(control.toValue('lang', 'javascript')).toEqual(
      Map({ body: 'legacy text', language: 'javascript' }),
    );
    expect(control.toValue('code', 'changed')).toEqual(Map({ body: 'changed' }));
  });

  it('preserves an existing empty string when changing the language', () => {
    const control = new CodeControl(props({ value: '' }));
    expect(control.state.lastKnownValue).toBe('');
    expect(control.toValue('lang', 'html')).toEqual(Map({ code: '', lang: 'html' }));
  });

  it('keeps existing map values and additional fields unchanged other than the edited field', () => {
    const value = Map({ code: 'existing', lang: 'html', extra: 'keep' });
    const control = new CodeControl(props({ value }));

    expect(control.state.lastKnownValue).toBe('existing');
    expect(control.getInitialLang()).toBe('html');
    expect(control.toValue('code', 'changed')).toEqual(value.set('code', 'changed'));
    expect(control.toValue('lang', 'javascript')).toEqual(value.set('lang', 'javascript'));
  });

  it('keeps string-output mode returning strings', () => {
    const control = new CodeControl(
      props({ field: Map({ output_code_only: true }), value: 'existing' }),
    );
    expect(control.state.lastKnownValue).toBe('existing');
    expect(control.toValue('code', 'changed')).toBe('changed');
    expect(control.toValue('lang', 'html')).toBe('existing');
  });

  it('still starts a new map value when no value exists', () => {
    const control = new CodeControl(props());
    expect(control.state.lastKnownValue).toBeUndefined();
    expect(control.toValue('code', 'new')).toEqual(Map({ code: 'new' }));
  });
});
