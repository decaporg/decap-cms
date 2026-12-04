import { Component } from 'react';
import { render } from '@testing-library/react';
import { fromJS } from 'immutable';

import ObjectControl from '../ObjectControl';

// Stands in for the editor control of a child field, which reports itself
// through the `controlRef` it gets, as the real Widget does.
class FakeChildControl extends Component {
  validate = jest.fn();

  render() {
    return <input ref={() => this.props.controlRef(this)} />;
  }
}

describe('ObjectControl', () => {
  const field = fromJS({
    name: 'object',
    widget: 'object',
    fields: [{ name: 'title', widget: 'string' }],
  });
  const props = {
    field,
    forID: 'forID',
    classNameWrapper: 'classNameWrapper',
    onChangeObject: jest.fn(),
    clearFieldErrors: jest.fn(),
    resolveWidget: jest.fn(),
    editorControl: FakeChildControl,
    parentIds: [],
    t: key => key,
  };

  it('should validate its child controls', () => {
    let object;
    render(<ObjectControl {...props} ref={ref => (object = ref)} />);

    object.validate();

    expect(object.childRefs.title.validate).toHaveBeenCalledTimes(1);
  });

  it('should not pass its child controls up to the control ref it received', () => {
    // Otherwise a nested control would replace the validator that the parent
    // registered for the field, and only that nested control would be validated.
    const controlRef = jest.fn();

    render(<ObjectControl {...props} controlRef={controlRef} />);

    expect(controlRef).not.toHaveBeenCalled();
  });
});
