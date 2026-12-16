import { Component } from 'react';
import { act, render } from '@testing-library/react';
import { fromJS } from 'immutable';
import { DecapCmsWidgetObject } from 'decap-cms-widget-object';

import ListControl from '../ListControl';

const validated = [];
let innerList;
const ObjectControl = DecapCmsWidgetObject.controlComponent;

/**
 * Stands in for EditorControl and Widget: registers itself with the controlRef
 * it receives and renders a real ListControl for list fields.
 */
class FakeEditorControl extends Component {
  state = { value: this.props.value };

  validate = () => validated.push(this.props.field.get('name'));

  setRef = ref => {
    if (!ref) return;
    this.innerWrappedControl = ref;
    innerList = ref;
    this.props.controlRef?.(this);
  };

  componentDidMount() {
    if (this.props.field.get('widget') !== 'list') this.props.controlRef?.(this);
  }

  render() {
    const { field } = this.props;
    if (field.get('widget') !== 'list') return null;
    return (
      <ListControl
        {...common}
        ref={this.setRef}
        field={field}
        forID={field.get('name')}
        value={this.state.value}
        onChange={value => this.setState({ value })}
        controlRef={this.props.controlRef}
        parentIds={this.props.parentIds}
        validate={jest.fn()}
      />
    );
  }
}

const common = {
  onChangeObject: jest.fn(),
  onValidateObject: jest.fn(),
  mediaPaths: fromJS({}),
  getAsset: jest.fn(),
  onOpenMediaLibrary: jest.fn(),
  onAddAsset: jest.fn(),
  onRemoveInsertedMedia: jest.fn(),
  classNameWrapper: 'w',
  setActiveStyle: jest.fn(),
  setInactiveStyle: jest.fn(),
  editorControl: FakeEditorControl,
  resolveWidget: jest.fn(),
  clearFieldErrors: jest.fn(),
  fieldsErrors: fromJS({}),
  parentIds: [],
  t: k => k,
};

function validateRegistered(control) {
  validated.length = 0;
  (control.innerWrappedControl?.validate ?? control.validate)();
}

describe('validation with a nested list', () => {
  beforeEach(() => {
    innerList = undefined;
    validated.length = 0;
  });

  it('a top-level list keeps validating its item fields after a nested list gains an item', () => {
    const field = fromJS({
      name: 'plans',
      widget: 'list',
      fields: [
        { name: 'name', widget: 'string' },
        { name: 'features', widget: 'list', field: { name: 'item', widget: 'string' } },
        { name: 'cta', widget: 'string' },
      ],
    });
    const registry = {};
    const controlRef = jest.fn();
    render(
      <ListControl
        {...common}
        // Widget registers itself, wrapping the ListControl, for the top-level field
        ref={r => r && (registry.plans = { innerWrappedControl: r })}
        field={field}
        forID="plans"
        onChange={jest.fn()}
        validate={jest.fn()}
        value={fromJS([{ name: 'Free', features: [], cta: '' }])}
        controlRef={controlRef}
      />,
    );
    expect(innerList).toBeDefined();
    act(() => innerList.addItem('One user'));

    // Only the Widget registers with the parent; the list never replaces it.
    expect(controlRef).not.toHaveBeenCalled();
    validateRegistered(registry.plans);
    expect(validated).toContain('name');
    expect(validated).toContain('cta');
  });

  it('a top-level object keeps validating its fields after a nested list gains an item', () => {
    const field = fromJS({
      name: 'seo',
      widget: 'object',
      fields: [
        { name: 'features', widget: 'list', field: { name: 'item', widget: 'string' } },
        { name: 'cta', widget: 'string' },
      ],
    });
    const registry = {};
    const controlRef = jest.fn();
    render(
      <ObjectControl
        {...common}
        // Widget registers itself, wrapping the ObjectControl, for the top-level field
        ref={r => r && (registry.seo = { innerWrappedControl: r })}
        field={field}
        forID="seo"
        value={fromJS({ features: [], cta: '' })}
        controlRef={controlRef}
      />,
    );
    expect(innerList).toBeDefined();
    act(() => innerList.addItem('x'));

    expect(controlRef).not.toHaveBeenCalled();
    // The nested list's own Widget stays registered, so focus can scroll to its label.
    expect(registry.seo.innerWrappedControl.childRefs.features).toBeInstanceOf(FakeEditorControl);
    validateRegistered(registry.seo);
    expect(validated).toContain('cta');
  });
});
