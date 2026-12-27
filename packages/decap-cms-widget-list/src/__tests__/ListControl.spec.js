import { fireEvent, render } from '@testing-library/react';
import { fromJS } from 'immutable';

import ListControl from '../ListControl';

jest.mock('decap-cms-widget-object', () => {
  const React = require('react');

  class MockObjectControl extends React.Component {
    render() {
      return <mock-object-control {...this.props}>{this.props.children}</mock-object-control>;
    }
  }

  return {
    controlComponent: MockObjectControl,
  };
});
jest.mock('decap-cms-ui-default', () => {
  const actual = jest.requireActual('decap-cms-ui-default');

  function ListItemTopBar(props) {
    return (
      <mock-list-item-top-bar {...props} onClick={props.onCollapseToggle}>
        <button onClick={props.onRemove}>Remove</button>
        {props.children}
      </mock-list-item-top-bar>
    );
  }

  return {
    ...actual,
    ListItemTopBar,
  };
});

// The mocks above are custom elements, which React 19 gives a `true` prop as an
// empty attribute and a `false` one not at all, while React 18 writes both as
// strings. Read the attribute the same way under either.
function isCollapsed(element) {
  const value = element.getAttribute('collapsed');
  return value === '' || value === 'true';
}

describe('ListControl', () => {
  const props = {
    onChange: jest.fn(),
    onChangeObject: jest.fn(),
    onValidateObject: jest.fn(),
    validate: jest.fn(),
    mediaPaths: fromJS({}),
    getAsset: jest.fn(),
    onOpenMediaLibrary: jest.fn(),
    onAddAsset: jest.fn(),
    onRemoveInsertedMedia: jest.fn(),
    classNameWrapper: 'classNameWrapper',
    setActiveStyle: jest.fn(),
    setInactiveStyle: jest.fn(),
    editorControl: jest.fn(),
    resolveWidget: jest.fn(),
    clearFieldErrors: jest.fn(),
    fieldsErrors: fromJS({}),
    entry: fromJS({
      path: 'posts/index.md',
    }),
    forID: 'forID',
    t: key => key,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    let id = 0;
    global.crypto.randomUUID = jest.fn(() => {
      return id++;
    });
  });
  it('should render empty list', () => {
    const field = fromJS({ name: 'list', label: 'List' });
    const { asFragment } = render(<ListControl {...props} field={field} />);

    expect(asFragment()).toMatchSnapshot();
  });

  it('should render list with string array', () => {
    const field = fromJS({ name: 'list', label: 'List' });
    const { asFragment } = render(
      <ListControl {...props} field={field} value={fromJS(['item 1', 'item 2'])} />,
    );

    expect(asFragment()).toMatchSnapshot();
  });

  it('should render list with nested object', () => {
    const field = fromJS({
      name: 'list',
      label: 'List',
      field: {
        name: 'object',
        widget: 'object',
        label: 'Object',
        fields: [{ name: 'title', widget: 'string', label: 'Title' }],
      },
    });
    const { asFragment, getByTestId } = render(
      <ListControl
        {...props}
        field={field}
        value={fromJS([{ object: { title: 'item 1' } }, { object: { title: 'item 2' } }])}
      />,
    );

    expect(isCollapsed(getByTestId('styled-list-item-top-bar-0'))).toBe(true);
    expect(isCollapsed(getByTestId('styled-list-item-top-bar-1'))).toBe(true);

    expect(isCollapsed(getByTestId('object-control-0'))).toBe(true);
    expect(isCollapsed(getByTestId('object-control-1'))).toBe(true);

    expect(asFragment()).toMatchSnapshot();
  });

  it('should render list with nested object with collapse = false', () => {
    const field = fromJS({
      name: 'list',
      label: 'List',
      collapsed: false,
      field: {
        name: 'object',
        widget: 'object',
        label: 'Object',
        fields: [{ name: 'title', widget: 'string', label: 'Title' }],
      },
    });
    const { asFragment, getByTestId } = render(
      <ListControl
        {...props}
        field={field}
        value={fromJS([{ object: { title: 'item 1' } }, { object: { title: 'item 2' } }])}
      />,
    );

    expect(isCollapsed(getByTestId('styled-list-item-top-bar-0'))).toBe(false);
    expect(isCollapsed(getByTestId('styled-list-item-top-bar-1'))).toBe(false);

    expect(isCollapsed(getByTestId('object-control-0'))).toBe(false);
    expect(isCollapsed(getByTestId('object-control-1'))).toBe(false);

    expect(asFragment()).toMatchSnapshot();
  });

  it('should collapse all items on top bar collapse click', () => {
    const field = fromJS({
      name: 'list',
      label: 'List',
      collapsed: false,
      field: {
        name: 'object',
        widget: 'object',
        label: 'Object',
        fields: [{ name: 'title', widget: 'string', label: 'Title' }],
      },
    });
    const { getByTestId } = render(
      <ListControl
        {...props}
        field={field}
        value={fromJS([{ object: { title: 'item 1' } }, { object: { title: 'item 2' } }])}
      />,
    );

    expect(isCollapsed(getByTestId('styled-list-item-top-bar-0'))).toBe(false);
    expect(isCollapsed(getByTestId('styled-list-item-top-bar-1'))).toBe(false);

    expect(isCollapsed(getByTestId('object-control-0'))).toBe(false);
    expect(isCollapsed(getByTestId('object-control-1'))).toBe(false);

    fireEvent.click(getByTestId('expand-button'));

    expect(isCollapsed(getByTestId('styled-list-item-top-bar-0'))).toBe(true);
    expect(isCollapsed(getByTestId('styled-list-item-top-bar-1'))).toBe(true);

    expect(isCollapsed(getByTestId('object-control-0'))).toBe(true);
    expect(isCollapsed(getByTestId('object-control-1'))).toBe(true);
  });

  it('should collapse a single item on collapse item click', () => {
    const field = fromJS({
      name: 'list',
      label: 'List',
      collapsed: false,
      field: {
        name: 'object',
        widget: 'object',
        label: 'Object',
        fields: [{ name: 'title', widget: 'string', label: 'Title' }],
      },
    });
    const { getByTestId } = render(
      <ListControl
        {...props}
        field={field}
        value={fromJS([{ object: { title: 'item 1' } }, { object: { title: 'item 2' } }])}
      />,
    );

    expect(isCollapsed(getByTestId('styled-list-item-top-bar-0'))).toBe(false);
    expect(isCollapsed(getByTestId('styled-list-item-top-bar-1'))).toBe(false);

    expect(isCollapsed(getByTestId('object-control-0'))).toBe(false);
    expect(isCollapsed(getByTestId('object-control-1'))).toBe(false);

    fireEvent.click(getByTestId('styled-list-item-top-bar-0'));

    expect(isCollapsed(getByTestId('styled-list-item-top-bar-0'))).toBe(true);
    expect(isCollapsed(getByTestId('styled-list-item-top-bar-1'))).toBe(false);

    expect(isCollapsed(getByTestId('object-control-0'))).toBe(true);
    expect(isCollapsed(getByTestId('object-control-1'))).toBe(false);
  });

  it('should expand all items on top bar expand click', () => {
    const field = fromJS({
      name: 'list',
      label: 'List',
      collapsed: true,
      field: {
        name: 'object',
        widget: 'object',
        label: 'Object',
        fields: [{ name: 'title', widget: 'string', label: 'Title' }],
      },
    });
    const { getByTestId } = render(
      <ListControl
        {...props}
        field={field}
        value={fromJS([{ object: { title: 'item 1' } }, { object: { title: 'item 2' } }])}
      />,
    );

    expect(isCollapsed(getByTestId('styled-list-item-top-bar-0'))).toBe(true);
    expect(isCollapsed(getByTestId('styled-list-item-top-bar-1'))).toBe(true);

    expect(isCollapsed(getByTestId('object-control-0'))).toBe(true);
    expect(isCollapsed(getByTestId('object-control-1'))).toBe(true);

    fireEvent.click(getByTestId('expand-button'));

    expect(isCollapsed(getByTestId('styled-list-item-top-bar-0'))).toBe(false);
    expect(isCollapsed(getByTestId('styled-list-item-top-bar-1'))).toBe(false);

    expect(isCollapsed(getByTestId('object-control-0'))).toBe(false);
    expect(isCollapsed(getByTestId('object-control-1'))).toBe(false);
  });

  it('should expand a single item on expand item click', () => {
    const field = fromJS({
      name: 'list',
      label: 'List',
      collapsed: true,
      field: {
        name: 'object',
        widget: 'object',
        label: 'Object',
        fields: [{ name: 'title', widget: 'string', label: 'Title' }],
      },
    });
    const { getByTestId } = render(
      <ListControl
        {...props}
        field={field}
        value={fromJS([{ object: { title: 'item 1' } }, { object: { title: 'item 2' } }])}
      />,
    );

    expect(isCollapsed(getByTestId('styled-list-item-top-bar-0'))).toBe(true);
    expect(isCollapsed(getByTestId('styled-list-item-top-bar-1'))).toBe(true);

    expect(isCollapsed(getByTestId('object-control-0'))).toBe(true);
    expect(isCollapsed(getByTestId('object-control-1'))).toBe(true);

    fireEvent.click(getByTestId('styled-list-item-top-bar-0'));

    expect(isCollapsed(getByTestId('styled-list-item-top-bar-0'))).toBe(false);
    expect(isCollapsed(getByTestId('styled-list-item-top-bar-1'))).toBe(true);

    expect(isCollapsed(getByTestId('object-control-0'))).toBe(false);
    expect(isCollapsed(getByTestId('object-control-1'))).toBe(true);
  });

  it('should use widget name when no summary or label are configured for mixed types', () => {
    const field = fromJS({
      name: 'list',
      label: 'List',
      collapsed: true,
      types: [
        {
          name: 'type_1_object',
          widget: 'object',
          fields: [
            { label: 'First Name', name: 'first_name', widget: 'string' },
            { label: 'Last Name', name: 'last_name', widget: 'string' },
          ],
        },
      ],
    });

    const { getAllByText } = render(
      <ListControl
        {...props}
        field={field}
        value={fromJS([{ first_name: 'hello', last_name: 'world', type: 'type_1_object' }])}
      />,
    );
    expect(getAllByText('type_1_object')[1]).toBeInTheDocument();
  });

  it('should use label when no summary is configured for mixed types', () => {
    const field = fromJS({
      name: 'list',
      label: 'List',
      collapsed: true,
      types: [
        {
          label: 'Type 1 Object',
          name: 'type_1_object',
          widget: 'object',
          fields: [
            { label: 'First Name', name: 'first_name', widget: 'string' },
            { label: 'Last Name', name: 'last_name', widget: 'string' },
          ],
        },
      ],
    });

    const { getAllByText } = render(
      <ListControl
        {...props}
        field={field}
        value={fromJS([{ first_name: 'hello', last_name: 'world', type: 'type_1_object' }])}
      />,
    );
    expect(getAllByText('Type 1 Object')[1]).toBeInTheDocument();
  });

  it('should use summary when configured for mixed types', () => {
    const field = fromJS({
      name: 'list',
      label: 'List',
      collapsed: true,
      types: [
        {
          label: 'Type 1 Object',
          name: 'type_1_object',
          summary: '{{first_name}} - {{last_name}} - {{filename}}.{{extension}}',
          widget: 'object',
          fields: [
            { label: 'First Name', name: 'first_name', widget: 'string' },
            { label: 'Last Name', name: 'last_name', widget: 'string' },
          ],
        },
      ],
    });

    const { getByText } = render(
      <ListControl
        {...props}
        field={field}
        value={fromJS([{ first_name: 'hello', last_name: 'world', type: 'type_1_object' }])}
      />,
    );
    expect(getByText('hello - world - index.md')).toBeInTheDocument();
  });

  it('should use widget name when no summary or label are configured for a single field', () => {
    const field = fromJS({
      name: 'list',
      label: 'List',
      collapsed: true,
      field: { name: 'name', widget: 'string' },
    });

    const { getByText } = render(<ListControl {...props} field={field} value={fromJS(['Name'])} />);
    expect(getByText('name')).toBeInTheDocument();
  });

  it('should use label when no summary is configured for a single field', () => {
    const field = fromJS({
      name: 'list',
      label: 'List',
      collapsed: true,
      field: { name: 'name', widget: 'string', label: 'Name' },
    });

    const { getByText } = render(<ListControl {...props} field={field} value={fromJS(['Name'])} />);
    expect(getByText('Name')).toBeInTheDocument();
  });

  it('should use summary when configured for a single field', () => {
    const field = fromJS({
      name: 'list',
      label: 'List',
      collapsed: true,
      summary: 'Name - {{fields.name}}',
      field: { name: 'name', widget: 'string', label: 'Name' },
    });

    const { getByText } = render(<ListControl {...props} field={field} value={fromJS(['Name'])} />);
    expect(getByText('Name - Name')).toBeInTheDocument();
  });

  it('should use first field value when no summary or label are configured for multiple fields', () => {
    const field = fromJS({
      name: 'list',
      label: 'List',
      collapsed: true,
      fields: [
        { name: 'first_name', widget: 'string', label: 'First Name' },
        { name: 'last_name', widget: 'string', label: 'Last Name' },
      ],
    });

    const { getByText } = render(
      <ListControl
        {...props}
        field={field}
        value={fromJS([{ first_name: 'hello', last_name: 'world' }])}
      />,
    );
    expect(getByText('hello')).toBeInTheDocument();
  });

  it('should show `No <field>` when value is missing from first field for multiple fields', () => {
    const field = fromJS({
      name: 'list',
      label: 'List',
      collapsed: true,
      fields: [
        { name: 'first_name', widget: 'string', label: 'First Name' },
        { name: 'last_name', widget: 'string', label: 'Last Name' },
      ],
    });

    const { getByText } = render(
      <ListControl {...props} field={field} value={fromJS([{ last_name: 'world' }])} />,
    );
    expect(getByText('No first_name')).toBeInTheDocument();
  });

  it('should use summary when configured for multiple fields', () => {
    const field = fromJS({
      name: 'list',
      label: 'List',
      collapsed: true,
      summary: '{{first_name}} - {{last_name}} - {{filename}}.{{extension}}',
      fields: [
        { name: 'first_name', widget: 'string', label: 'First Name' },
        { name: 'last_name', widget: 'string', label: 'Last Name' },
      ],
    });

    const { getByText } = render(
      <ListControl
        {...props}
        field={field}
        value={fromJS([{ first_name: 'hello', last_name: 'world' }])}
      />,
    );
    expect(getByText('hello - world - index.md')).toBeInTheDocument();
  });

  it('should render list with fields with default collapse ("true") and minimize_collapsed ("false")', () => {
    const field = fromJS({
      name: 'list',
      label: 'List',
      fields: [{ label: 'String', name: 'string', widget: 'string' }],
    });
    const { asFragment, getByTestId } = render(
      <ListControl
        {...props}
        field={field}
        value={fromJS([{ string: 'item 1' }, { string: 'item 2' }])}
      />,
    );

    expect(isCollapsed(getByTestId('styled-list-item-top-bar-0'))).toBe(true);
    expect(isCollapsed(getByTestId('styled-list-item-top-bar-1'))).toBe(true);

    expect(isCollapsed(getByTestId('object-control-0'))).toBe(true);
    expect(isCollapsed(getByTestId('object-control-1'))).toBe(true);

    expect(asFragment()).toMatchSnapshot();
  });

  it('should render list with fields with collapse = "false" and default minimize_collapsed ("false")', () => {
    const field = fromJS({
      name: 'list',
      label: 'List',
      collapsed: false,
      fields: [{ label: 'String', name: 'string', widget: 'string' }],
    });
    const { asFragment, getByTestId } = render(
      <ListControl
        {...props}
        field={field}
        value={fromJS([{ string: 'item 1' }, { string: 'item 2' }])}
      />,
    );

    expect(isCollapsed(getByTestId('styled-list-item-top-bar-0'))).toBe(false);
    expect(isCollapsed(getByTestId('styled-list-item-top-bar-1'))).toBe(false);

    expect(isCollapsed(getByTestId('object-control-0'))).toBe(false);
    expect(isCollapsed(getByTestId('object-control-1'))).toBe(false);

    expect(asFragment()).toMatchSnapshot();
  });

  it('should render list with fields with default collapse ("true") and minimize_collapsed = "true"', () => {
    const field = fromJS({
      name: 'list',
      label: 'List',
      minimize_collapsed: true,
      fields: [{ label: 'String', name: 'string', widget: 'string' }],
    });
    const { asFragment, getByTestId, queryByTestId } = render(
      <ListControl
        {...props}
        field={field}
        value={fromJS([{ string: 'item 1' }, { string: 'item 2' }])}
      />,
    );

    expect(queryByTestId('styled-list-item-top-bar-0')).toBeNull();
    expect(queryByTestId('styled-list-item-top-bar-1')).toBeNull();

    expect(queryByTestId('object-control-0')).toBeNull();
    expect(queryByTestId('object-control-1')).toBeNull();

    expect(asFragment()).toMatchSnapshot();

    fireEvent.click(getByTestId('expand-button'));

    expect(isCollapsed(getByTestId('styled-list-item-top-bar-0'))).toBe(true);
    expect(isCollapsed(getByTestId('styled-list-item-top-bar-1'))).toBe(true);

    expect(isCollapsed(getByTestId('object-control-0'))).toBe(true);
    expect(isCollapsed(getByTestId('object-control-1'))).toBe(true);
  });

  it('should render list with fields with collapse = "false" and default minimize_collapsed = "true"', () => {
    const field = fromJS({
      name: 'list',
      label: 'List',
      collapsed: false,
      minimize_collapsed: true,
      fields: [{ label: 'String', name: 'string', widget: 'string' }],
    });
    const { asFragment, getByTestId, queryByTestId } = render(
      <ListControl
        {...props}
        field={field}
        value={fromJS([{ string: 'item 1' }, { string: 'item 2' }])}
      />,
    );

    expect(isCollapsed(getByTestId('styled-list-item-top-bar-0'))).toBe(false);
    expect(isCollapsed(getByTestId('styled-list-item-top-bar-1'))).toBe(false);

    expect(isCollapsed(getByTestId('object-control-0'))).toBe(false);
    expect(isCollapsed(getByTestId('object-control-1'))).toBe(false);

    expect(asFragment()).toMatchSnapshot();

    fireEvent.click(getByTestId('expand-button'));

    expect(queryByTestId('styled-list-item-top-bar-0')).toBeNull();
    expect(queryByTestId('styled-list-item-top-bar-1')).toBeNull();

    expect(queryByTestId('object-control-0')).toBeNull();
    expect(queryByTestId('object-control-1')).toBeNull();
  });

  it('should add to list when add button is clicked', () => {
    const field = fromJS({
      name: 'list',
      label: 'List',
      fields: [{ label: 'String', name: 'string', widget: 'string' }],
    });
    const { asFragment, getByText, queryByTestId, rerender, getByTestId } = render(
      <ListControl {...props} field={field} value={fromJS([])} />,
    );

    expect(queryByTestId('object-control-0')).toBeNull();

    fireEvent.click(getByText('editor.editorWidgets.list.add'));

    expect(props.onChange).toHaveBeenCalledTimes(1);
    expect(props.onChange).toHaveBeenCalledWith(fromJS([{}]));

    rerender(<ListControl {...props} field={field} value={fromJS([{}])} />);

    expect(isCollapsed(getByTestId('styled-list-item-top-bar-0'))).toBe(false);
    expect(isCollapsed(getByTestId('object-control-0'))).toBe(false);

    expect(asFragment()).toMatchSnapshot();
  });

  it('should remove from list when remove button is clicked', () => {
    const field = fromJS({
      name: 'list',
      label: 'List',
      collapsed: false,
      minimize_collapsed: true,
      fields: [{ label: 'String', name: 'string', widget: 'string' }],
    });
    const { asFragment, getAllByText, rerender } = render(
      <ListControl
        {...props}
        field={field}
        value={fromJS([{ string: 'item 1' }, { string: 'item 2' }])}
      />,
    );

    expect(asFragment()).toMatchSnapshot();

    let mock;
    try {
      mock = jest.spyOn(console, 'error').mockImplementation(() => undefined);

      const items = getAllByText('Remove');
      fireEvent.click(items[0]);

      expect(props.onChange).toHaveBeenCalledTimes(1);
      expect(props.onChange).toHaveBeenCalledWith(fromJS([{ string: 'item 2' }]), undefined);

      rerender(<ListControl {...props} field={field} value={fromJS([{ string: 'item 2' }])} />);

      expect(asFragment()).toMatchSnapshot();
    } finally {
      mock.mockRestore();
    }
  });

  it('should remove from a single field list that has metadata', () => {
    const field = fromJS({
      name: 'list',
      label: 'List',
      field: { label: 'Author', name: 'author', widget: 'relation', collection: 'authors' },
    });
    const metadata = fromJS({
      author: { authors: { 'author-a': { title: 'A' }, 'author-b': { title: 'B' } } },
    });
    const { getAllByText } = render(
      <ListControl
        {...props}
        field={field}
        metadata={metadata}
        value={fromJS(['author-a', 'author-b'])}
      />,
    );

    fireEvent.click(getAllByText('Remove')[0]);

    expect(props.onChange).toHaveBeenCalledTimes(1);
    expect(props.onChange).toHaveBeenCalledWith(fromJS(['author-b']), { list: metadata });
  });

  it('should give validation error if below min elements', () => {
    const field = fromJS({
      name: 'list',
      label: 'List',
      collapsed: false,
      minimize_collapsed: true,
      required: true,
      min: 2,
      max: 3,
      fields: [{ label: 'String', name: 'string', widget: 'string' }],
    });
    const listControl = new ListControl({
      ...props,
      field,
      value: fromJS([{ string: 'item 1' }]),
    });

    listControl.validate();
    expect(props.onValidateObject).toHaveBeenCalledWith('forID', [
      {
        message: 'editor.editorControlPane.widget.rangeCount',
        type: 'RANGE',
      },
    ]);
  });

  it('should give min validation error if below min elements', () => {
    const field = fromJS({
      name: 'list',
      label: 'List',
      collapsed: false,
      minimize_collapsed: true,
      required: true,
      min: 2,
      fields: [{ label: 'String', name: 'string', widget: 'string' }],
    });
    const listControl = new ListControl({
      ...props,
      field,
      value: fromJS([{ string: 'item 1' }]),
    });

    listControl.validate();
    expect(props.onValidateObject).toHaveBeenCalledWith('forID', [
      {
        message: 'editor.editorControlPane.widget.rangeMin',
        type: 'RANGE',
      },
    ]);
  });

  it('should give validation error if above max elements', () => {
    const field = fromJS({
      name: 'list',
      label: 'List',
      collapsed: false,
      minimize_collapsed: true,
      required: true,
      min: 2,
      max: 3,
      fields: [{ label: 'String', name: 'string', widget: 'string' }],
    });
    const listControl = new ListControl({
      ...props,
      field,
      value: fromJS([
        { string: 'item 1' },
        { string: 'item 2' },
        { string: 'item 3' },
        { string: 'item 4' },
      ]),
    });

    listControl.validate();
    expect(props.onValidateObject).toHaveBeenCalledWith('forID', [
      {
        message: 'editor.editorControlPane.widget.rangeCount',
        type: 'RANGE',
      },
    ]);
  });

  it('should give max validation error if above max elements', () => {
    const field = fromJS({
      name: 'list',
      label: 'List',
      collapsed: false,
      minimize_collapsed: true,
      required: true,
      max: 3,
      fields: [{ label: 'String', name: 'string', widget: 'string' }],
    });
    const listControl = new ListControl({
      ...props,
      field,
      value: fromJS([
        { string: 'item 1' },
        { string: 'item 2' },
        { string: 'item 3' },
        { string: 'item 4' },
      ]),
    });

    listControl.validate();
    expect(props.onValidateObject).toHaveBeenCalledWith('forID', [
      {
        message: 'editor.editorControlPane.widget.rangeMax',
        type: 'RANGE',
      },
    ]);
  });

  it('should give no validation error if between min and max elements', () => {
    const field = fromJS({
      name: 'list',
      label: 'List',
      collapsed: false,
      minimize_collapsed: true,
      required: true,
      min: 2,
      max: 3,
      fields: [{ label: 'String', name: 'string', widget: 'string' }],
    });
    const listControl = new ListControl({
      ...props,
      field,
      value: fromJS([{ string: 'item 1' }, { string: 'item 2' }, { string: 'item 3' }]),
    });

    listControl.validate();
    expect(props.onValidateObject).toHaveBeenCalledWith('forID', []);
  });

  it('should give no validation error if no elements and optional', () => {
    const field = fromJS({
      name: 'list',
      label: 'List',
      collapsed: false,
      minimize_collapsed: true,
      required: false,
      min: 2,
      max: 3,
      fields: [{ label: 'String', name: 'string', widget: 'string' }],
    });
    const listControl = new ListControl({
      ...props,
      field,
      value: fromJS([]),
    });

    listControl.validate();
    expect(props.onValidateObject).toHaveBeenCalledWith('forID', []);
  });

  const typedField = fromJS({
    name: 'list',
    label: 'List',
    types: [
      {
        name: 'type_one',
        widget: 'object',
        fields: [{ name: 'text', widget: 'markdown', label: 'Text' }],
      },
    ],
  });

  it('should apply a change to the item it was made on after an earlier item is removed', () => {
    const value = fromJS([
      { type: 'type_one', text: 'one' },
      { type: 'type_one', text: 'two' },
      { type: 'type_one', text: 'three' },
    ]);

    let control;
    const { getAllByText, rerender } = render(
      <ListControl ref={ref => (control = ref)} {...props} field={typedField} value={value} />,
    );

    const changeThirdItem = control.handleChangeFor(control.state.keys[2]);

    fireEvent.click(getAllByText('Remove')[0]);
    const afterRemoval = props.onChange.mock.calls[0][0];
    rerender(
      <ListControl
        ref={ref => (control = ref)}
        {...props}
        field={typedField}
        value={afterRemoval}
      />,
    );

    changeThirdItem(fromJS({ name: 'text' }), 'three edited');

    const written = props.onChange.mock.calls[1][0].toJS();
    expect(written).toHaveLength(2);
    expect(written[1]).toEqual({ type: 'type_one', text: 'three edited' });
  });

  it('should discard a change made on an item that has since been removed', () => {
    const value = fromJS([
      { type: 'type_one', text: 'one' },
      { type: 'type_one', text: 'two' },
    ]);

    let control;
    const { getAllByText, rerender } = render(
      <ListControl ref={ref => (control = ref)} {...props} field={typedField} value={value} />,
    );

    const changeSecondItem = control.handleChangeFor(control.state.keys[1]);

    fireEvent.click(getAllByText('Remove')[1]);
    const afterRemoval = props.onChange.mock.calls[0][0];
    rerender(
      <ListControl
        ref={ref => (control = ref)}
        {...props}
        field={typedField}
        value={afterRemoval}
      />,
    );

    changeSecondItem(fromJS({ name: 'text' }), 'text for a removed item');

    expect(props.onChange).toHaveBeenCalledTimes(1);
  });

  describe('comma separated input', () => {
    const field = fromJS({ name: 'tags', label: 'Tags' });

    it('should not save an empty item left by a trailing comma', () => {
      const { container, rerender } = render(
        <ListControl {...props} field={field} value={fromJS([])} />,
      );
      const input = container.querySelector('input');

      fireEvent.change(input, { target: { value: 'tag one, ' } });
      const typedValue = props.onChange.mock.calls.at(-1)[0];
      rerender(<ListControl {...props} field={field} value={typedValue} />);
      fireEvent.blur(input);

      expect(props.onChange).toHaveBeenLastCalledWith(fromJS(['tag one']));
    });
  });

  describe('widget defaults', () => {
    const widgets = {
      boolean: { default: false },
      counter: { default: field => field.get('min') },
      broken: {
        default: () => {
          throw new Error('broken');
        },
      },
    };
    function resolveWidget(name) {
      return widgets[name] || {};
    }

    it('should fill in new items with widget defaults', () => {
      jest.spyOn(console, 'error').mockImplementation(() => {});
      const field = fromJS({
        name: 'list',
        label: 'List',
        fields: [
          { name: 'url', widget: 'string' },
          { name: 'external', widget: 'boolean' },
          { name: 'featured', widget: 'boolean', default: true },
          { name: 'hidden', widget: 'boolean', default: null },
          { name: 'count', widget: 'counter', min: 3 },
          { name: 'other', widget: 'broken' },
          { name: 'options', widget: 'object', fields: [{ name: 'a', widget: 'boolean' }] },
          {
            name: 'extra',
            widget: 'object',
            required: false,
            fields: [{ name: 'b', widget: 'boolean' }],
          },
        ],
      });
      const { getByText } = render(
        <ListControl {...props} resolveWidget={resolveWidget} field={field} value={fromJS([])} />,
      );

      fireEvent.click(getByText('editor.editorWidgets.list.add'));

      expect(props.onChange).toHaveBeenCalledWith(
        fromJS([{ external: false, featured: true, count: 3, options: { a: false } }]),
      );
      expect(console.error).toHaveBeenCalledTimes(1);
      console.error.mockRestore();
    });

    it('should give a new item the nested list items a new entry would get', () => {
      const field = fromJS({
        name: 'plans',
        label: 'Plans',
        fields: [
          { name: 'name', widget: 'string' },
          {
            name: 'features',
            widget: 'list',
            fields: [
              { name: 'label', widget: 'string', default: 'Feature' },
              { name: 'included', widget: 'boolean' },
            ],
          },
        ],
      });
      const { getByText } = render(
        <ListControl {...props} resolveWidget={resolveWidget} field={field} value={fromJS([])} />,
      );

      fireEvent.click(getByText('editor.editorWidgets.list.add'));

      expect(props.onChange).toHaveBeenCalledWith(
        fromJS([{ features: [{ label: 'Feature', included: false }] }]),
      );
    });

    it('should use the widget default for a new item of a single field list', () => {
      const field = fromJS({
        name: 'list',
        label: 'List',
        field: { name: 'flag', widget: 'boolean' },
      });
      const { getByText } = render(
        <ListControl {...props} resolveWidget={resolveWidget} field={field} value={fromJS([])} />,
      );

      fireEvent.click(getByText('editor.editorWidgets.list.add'));

      expect(props.onChange).toHaveBeenCalledWith(fromJS([false]));
    });
  });

  it.each([
    [0, '0 Autor_innen'],
    [1, '1 Autor_in'],
    [2, '2 Autor_innen'],
  ])('should preserve configured label casing for %i items', (count, heading) => {
    const field = fromJS({
      name: 'author',
      label: 'Autor_innen',
      label_singular: 'Autor_in',
      fields: [{ label: 'Name', name: 'name', widget: 'string' }],
    });
    function t(key, options) {
      return key === 'editor.editorWidgets.list.add' ? `${options.item} hinzufügen` : key;
    }
    const { getByText } = render(
      <ListControl
        {...props}
        field={field}
        value={fromJS(Array.from({ length: count }, () => ({ name: 'Name' })))}
        t={t}
      />,
    );

    expect(getByText(heading)).toBeInTheDocument();
    expect(getByText('Autor_in hinzufügen')).toBeInTheDocument();
    expect(props.onChange).not.toHaveBeenCalled();
  });

  it.each(['API', 'article'])('should preserve the fallback list label %s', label => {
    const field = fromJS({
      name: 'list',
      label,
      fields: [{ label: 'Title', name: 'title', widget: 'string' }],
    });
    function t(key, options) {
      return key === 'editor.editorWidgets.list.add' ? `Add ${options.item}` : key;
    }
    const { getByText } = render(<ListControl {...props} field={field} t={t} />);

    expect(getByText(`0 ${label}`)).toBeInTheDocument();
    expect(getByText(`Add ${label}`)).toBeInTheDocument();
  });
});
