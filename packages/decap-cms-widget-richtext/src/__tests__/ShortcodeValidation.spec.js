import { Component } from 'react';
import { render, act } from '@testing-library/react';
import { fromJS, Map } from 'immutable';
import DecapCmsWidgetObject from 'decap-cms-widget-object';

import Widget from '../../../decap-cms-core/src/components/Editor/EditorControlPane/Widget';
import ListControl from '../../../decap-cms-widget-list/src/ListControl';
import RichtextControl from '../RichtextControl';

const ObjectControl = DecapCmsWidgetObject.controlComponent;

let mockElements = [];

jest.mock('platejs/react', () => ({
  ParagraphPlugin: { key: 'p' },
  PlateElement: ({ children }) => <div>{children}</div>,
  useEditorRef: () => ({
    children: [],
    isVoid: () => false,
    api: { findPath: () => [0] },
    tf: { insertNodes: jest.fn() },
  }),
  useEditorSelection: () => null,
  useEditorSelector: () => false,
}));

jest.mock('slate', () => ({
  Range: { isRange: () => false, includes: () => false },
  setNodes: jest.fn(),
}));

jest.mock('../RichtextControl/VisualEditor', () => {
  const ShortcodeElementComponent =
    require('../RichtextControl/components/Element/ShortcodeElement').default;
  return function MockVisualEditor({ onMode }) {
    return (
      <div data-testid="mock-visual-editor">
        <button type="button" onClick={() => onMode('raw')}>
          switch-to-raw
        </button>
        {mockElements.map(el => (
          <ShortcodeElementComponent key={el.key} element={el.element} attributes={{}} />
        ))}
      </div>
    );
  };
});

jest.mock('../RichtextControl/RawEditor', () => {
  return function MockRawEditor({ onMode }) {
    return (
      <div data-testid="mock-raw-editor">
        <button type="button" onClick={() => onMode('rich_text')}>
          switch-to-rich-text
        </button>
      </div>
    );
  };
});

class SimpleStringControl extends Component {
  render() {
    return (
      <input
        id={this.props.forID}
        value={this.props.value || ''}
        onChange={e => this.props.onChange(e.target.value)}
        onBlur={this.props.setInactiveStyle}
      />
    );
  }
}

const widgetRegistry = {
  object: { control: ObjectControl },
  list: { control: ListControl },
  string: { control: SimpleStringControl },
};

function resolveWidget(name) {
  return widgetRegistry[name || 'string'] || widgetRegistry.string;
}

let fieldIdCounter = 0;

/**
 * Mirrors EditorControl.js's validation contract:
 * - reads `onValidate` (ignores `onValidateObject`)
 * - forwards `onValidateObject = onValidate` to nested controls
 * - binds `this.uniqueFieldId` into the `onValidate` passed to `Widget`
 */
class FakeEditorControl extends Component {
  uniqueFieldId = `${this.props.field.get('name') || 'field'}-field-${++fieldIdCounter}`;
  widgetRef = null;

  handleChange = (newValue, newMetadata) => {
    this.props.onChange(this.props.field, newValue, newMetadata);
    this.props.clearFieldErrors?.(this.uniqueFieldId);
  };

  handleValidate = errors => {
    this.props.onValidate(this.uniqueFieldId, errors);
  };

  render() {
    const {
      field,
      value,
      fieldsErrors,
      onValidate,
      clearFieldErrors,
      controlRef,
      parentIds = [],
      isEditorComponent,
      isNewEditorComponent,
      isDisabled,
      isFieldDuplicate,
      isFieldHidden,
      locale,
      isParentListCollapsed,
    } = this.props;
    const widget = resolveWidget(field.get('widget'));
    const errors = fieldsErrors?.get(this.uniqueFieldId);

    return (
      <div data-testid={`control-${this.uniqueFieldId}`}>
        {errors &&
          errors.map(err => (
            <span key={err.type} role="alert">
              {err.message}
            </span>
          ))}
        <Widget
          ref={ref => {
            this.widgetRef = ref;
          }}
          controlComponent={widget.control}
          field={field}
          value={value}
          hasActiveStyle={false}
          setActiveStyle={() => {}}
          setInactiveStyle={() => {}}
          classNameWrapper="wrapper"
          classNameWidget="widget"
          classNameWidgetActive="widget-active"
          classNameLabel="label"
          classNameLabelActive="label-active"
          mediaPaths={Map()}
          fieldsErrors={fieldsErrors}
          onChange={this.handleChange}
          onValidate={onValidate && this.handleValidate}
          onValidateObject={onValidate}
          controlRef={controlRef}
          onOpenMediaLibrary={() => {}}
          onClearMediaControl={() => {}}
          onRemoveMediaControl={() => {}}
          onPersistMedia={() => {}}
          onAddAsset={() => {}}
          onRemoveInsertedMedia={() => {}}
          getAsset={() => ''}
          resolveWidget={resolveWidget}
          widget={widget}
          getEditorComponents={() => Map()}
          query={() => {}}
          clearSearch={() => {}}
          clearFieldErrors={clearFieldErrors || jest.fn()}
          editorControl={FakeEditorControl}
          uniqueFieldId={this.uniqueFieldId}
          loadEntry={() => {}}
          t={(key, opts) => (opts?.fieldLabel ? `${key}:${opts.fieldLabel}` : key)}
          isEditorComponent={isEditorComponent}
          isNewEditorComponent={isNewEditorComponent}
          entry={Map()}
          getEntry={() => Map()}
          parentIds={parentIds}
          isDisabled={isDisabled}
          isFieldDuplicate={isFieldDuplicate}
          isFieldHidden={isFieldHidden}
          locale={locale}
          isParentListCollapsed={isParentListCollapsed}
        />
      </div>
    );
  }
}

function makeShortcodeElement(key, shortcode, shortcodeData = {}) {
  return {
    key,
    element: {
      type: 'shortcode',
      id: shortcode,
      data: { shortcode, shortcodeData },
      children: [{ text: '' }],
    },
  };
}

function renderRichtext(editorComponents, overrides = {}) {
  let instance;
  const onValidateObject = jest.fn();
  const clearFieldErrors = jest.fn();
  const validate = jest.fn();
  const baseProps = {
    field: fromJS({ name: 'body', widget: 'richtext' }),
    forID: 'body-field-root',
    parentIds: ['entry-root'],
    value: 'content',
    classNameWrapper: 'wrapper',
    onChange: jest.fn(),
    onAddAsset: jest.fn(),
    getAsset: jest.fn(),
    editorControl: FakeEditorControl,
    getEditorComponents: () => Map(editorComponents),
    fieldsErrors: Map(),
    onValidateObject,
    clearFieldErrors,
    validate,
    hasActiveStyle: false,
    t: key => key,
    ...overrides,
  };

  const utils = render(<RichtextControl ref={ref => (instance = ref)} {...baseProps} />);
  return {
    ...utils,
    getInstance: () => instance,
    onValidateObject,
    clearFieldErrors,
    validate,
    baseProps,
  };
}

describe('RichtextControl shortcode field validation (#6986)', () => {
  beforeEach(() => {
    localStorage.clear();
    mockElements = [];
    fieldIdCounter = 0;
  });

  it('validates nested required fields inside a list editor component and preserves parentIds', () => {
    mockElements = [
      makeShortcodeElement('sc-1', 'collection', {
        cards: [{ title: '' }],
      }),
    ];
    const components = {
      collection: {
        id: 'collection',
        label: 'Collection',
        widget: 'object',
        collapsed: true,
        fields: fromJS([
          {
            label: 'Cards',
            name: 'cards',
            widget: 'list',
            fields: [
              {
                label: 'Title',
                name: 'title',
                widget: 'string',
                required: true,
              },
            ],
          },
        ]),
      },
    };

    const { getInstance, onValidateObject, validate } = renderRichtext(components);

    act(() => {
      getInstance().validate();
    });

    expect(validate).toHaveBeenCalledTimes(1);
    const presenceCalls = onValidateObject.mock.calls.filter(([, errors]) =>
      errors.some(err => err.type === 'PRESENCE'),
    );
    expect(presenceCalls.length).toBeGreaterThan(0);
    expect(presenceCalls[0][1][0].parentIds).toContain('body-field-root');
  });

  it('validates direct required and pattern fields and handles blur without throwing', () => {
    mockElements = [
      makeShortcodeElement('sc-1', 'badge', {
        label: '',
        code: 'abc',
      }),
    ];
    const components = {
      badge: {
        id: 'badge',
        label: 'Badge',
        widget: 'object',
        fields: fromJS([
          { label: 'Label', name: 'label', widget: 'string', required: true },
          {
            label: 'Code',
            name: 'code',
            widget: 'string',
            pattern: ['^[0-9]+$', 'Must be numeric'],
          },
        ]),
      },
    };

    const { getInstance, onValidateObject, container } = renderRichtext(components);

    act(() => {
      getInstance().validate();
    });

    expect(
      onValidateObject.mock.calls.some(([, errors]) => errors.some(err => err.type === 'PRESENCE')),
    ).toBe(true);
    expect(
      onValidateObject.mock.calls.some(([, errors]) => errors.some(err => err.type === 'PATTERN')),
    ).toBe(true);

    onValidateObject.mockClear();
    const inputs = container.querySelectorAll('input');
    expect(() => {
      act(() => {
        inputs[1].focus();
        inputs[1].blur();
      });
    }).not.toThrow();
    expect(
      onValidateObject.mock.calls.some(([, errors]) => errors.some(err => err.type === 'PATTERN')),
    ).toBe(true);
  });

  it('validates multiple instances of the same editor component', () => {
    mockElements = [
      makeShortcodeElement('sc-1', 'callout', { title: '' }),
      makeShortcodeElement('sc-2', 'callout', { title: '' }),
    ];
    const components = {
      callout: {
        id: 'callout',
        label: 'Callout',
        widget: 'object',
        fields: fromJS([{ label: 'Title', name: 'title', widget: 'string', required: true }]),
      },
    };

    const { getInstance, onValidateObject } = renderRichtext(components);

    act(() => {
      getInstance().validate();
    });

    const presenceIds = onValidateObject.mock.calls
      .filter(([, errors]) => errors.some(err => err.type === 'PRESENCE'))
      .map(([id]) => id);
    expect(new Set(presenceIds).size).toBe(2);
  });

  it('clears reported errors (including RANGE errors without parentIds) and unregisters on unmount', () => {
    mockElements = [
      makeShortcodeElement('sc-1', 'collection', {
        cards: [{ title: '' }],
      }),
    ];
    const components = {
      collection: {
        id: 'collection',
        label: 'Collection',
        widget: 'object',
        fields: fromJS([
          {
            label: 'Cards',
            name: 'cards',
            widget: 'list',
            min: 2,
            fields: [{ label: 'Title', name: 'title', widget: 'string', required: true }],
          },
        ]),
      },
    };

    const { getInstance, onValidateObject, clearFieldErrors, rerender, baseProps } =
      renderRichtext(components);

    act(() => {
      getInstance().validate();
    });

    const errorFieldIds = onValidateObject.mock.calls
      .filter(([, errors]) => errors.length > 0)
      .map(([id]) => id);
    const hasRangeError = onValidateObject.mock.calls.some(([, errors]) =>
      errors.some(err => err.type === 'RANGE' && !err.parentIds),
    );
    expect(hasRangeError).toBe(true);
    expect(errorFieldIds.length).toBeGreaterThanOrEqual(2);

    const instance = getInstance();
    // Unmount the shortcode by removing it from the editor
    mockElements = [];
    rerender(<RichtextControl {...baseProps} value="updated" />);

    errorFieldIds.forEach(id => {
      expect(clearFieldErrors).toHaveBeenCalledWith(id);
    });

    // Validate again after unmount: no stale shortcode control should run
    onValidateObject.mockClear();
    act(() => {
      instance.validate();
    });
    expect(onValidateObject).not.toHaveBeenCalled();
  });

  it('clears stale errors when toggling to raw mode', () => {
    mockElements = [makeShortcodeElement('sc-1', 'callout', { title: '' })];
    const components = {
      callout: {
        id: 'callout',
        label: 'Callout',
        widget: 'object',
        fields: fromJS([{ label: 'Title', name: 'title', widget: 'string', required: true }]),
      },
    };

    const { getInstance, onValidateObject, clearFieldErrors, getByText } =
      renderRichtext(components);

    act(() => {
      getInstance().validate();
    });

    const errorFieldIds = onValidateObject.mock.calls
      .filter(([, errors]) => errors.length > 0)
      .map(([id]) => id);
    expect(errorFieldIds.length).toBe(1);

    act(() => {
      getByText('switch-to-raw').click();
    });

    expect(clearFieldErrors).toHaveBeenCalledWith(errorFieldIds[0]);
  });

  it('shouldComponentUpdate responds to fieldsErrors and state changes only', () => {
    const { getInstance, baseProps } = renderRichtext({});
    const instance = getInstance();

    expect(instance.shouldComponentUpdate(baseProps, instance.state)).toBe(false);
    expect(instance.shouldComponentUpdate(baseProps)).toBe(false);
    expect(instance.shouldComponentUpdate({ ...baseProps, fieldsErrors: Map({ a: [] }) })).toBe(
      true,
    );
    expect(instance.shouldComponentUpdate(baseProps, { ...instance.state, mode: 'raw' })).toBe(
      true,
    );
  });
});
