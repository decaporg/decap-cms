import { Component } from 'react';
import PropTypes from 'prop-types';
import ImmutablePropTypes from 'react-immutable-proptypes';
import { List, Map } from 'immutable';
import memoize from 'lodash/memoize';
import trimEnd from 'lodash/trimEnd';

import RawEditor from './RawEditor';
import VisualEditor from './VisualEditor';
import { EditorProvider } from './editorContext';

const MODE_STORAGE_KEY = 'cms.md-mode';

// TODO: passing the editorControl and components like this is horrible, should
// be handled through Redux and a separate registry store for instances
let editorControl;
// eslint-disable-next-line func-style
let _getEditorComponents = () => Map();

export function getEditorControl() {
  return editorControl;
}

export function getEditorComponents() {
  return _getEditorComponents();
}

export default class MarkdownControl extends Component {
  static propTypes = {
    onChange: PropTypes.func.isRequired,
    onAddAsset: PropTypes.func.isRequired,
    getAsset: PropTypes.func.isRequired,
    classNameWrapper: PropTypes.string.isRequired,
    editorControl: PropTypes.elementType.isRequired,
    value: PropTypes.string,
    field: ImmutablePropTypes.map.isRequired,
    getEditorComponents: PropTypes.func,
    forID: PropTypes.string,
    fieldsErrors: ImmutablePropTypes.map,
    onValidateObject: PropTypes.func,
    clearFieldErrors: PropTypes.func,
    parentIds: PropTypes.arrayOf(PropTypes.string),
    validate: PropTypes.func,
    hasActiveStyle: PropTypes.bool,
    t: PropTypes.func.isRequired,
  };

  static defaultProps = {
    value: '',
  };

  shortcodeControls = {};

  registerShortcodeControl = (key, control) => {
    this.shortcodeControls[key] = control;
  };

  unregisterShortcodeControl = key => {
    delete this.shortcodeControls[key];
  };

  getStableParentIds = memoize(
    (parentIds, forID) => (forID ? [...(parentIds || []), forID] : [...(parentIds || [])]),
    (parentIds, forID) => JSON.stringify([parentIds || [], forID]),
  );

  constructor(props) {
    super(props);
    editorControl = props.editorControl;
    // Without a saved preference, start in the first mode listed in `modes`.
    const preferredMode = localStorage.getItem(MODE_STORAGE_KEY) ?? this.getAllowedModes()[0];

    _getEditorComponents = props.getEditorComponents;
    this.state = {
      mode:
        // When used inside a container/shortcode editor component, default to
        // raw mode — the widget type already implies the editing surface.
        props.isEditorComponent
          ? 'raw'
          : this.getAllowedModes().indexOf(preferredMode) !== -1
          ? preferredMode
          : this.getAllowedModes()[0],
      pendingFocus: false,
    };
  }

  componentDidMount() {
    // Manually validate PropTypes - React 19 breaking change
    PropTypes.checkPropTypes(MarkdownControl.propTypes, this.props, 'prop', 'MarkdownControl');

    // Ensure containerised widgets start in the correct mode even if the
    // constructor ran before the prop was available (e.g. HMR / late prop).
    if (this.props.isEditorComponent && this.state.mode !== 'raw') {
      this.setState({ mode: 'raw' });
    }
  }

  shouldComponentUpdate(nextProps, nextState) {
    return (
      this.props.value !== nextProps.value ||
      this.props.classNameWrapper !== nextProps.classNameWrapper ||
      this.props.hasActiveStyle !== nextProps.hasActiveStyle ||
      this.props.fieldsErrors !== nextProps.fieldsErrors ||
      (nextState !== undefined && this.state !== nextState)
    );
  }

  validate = () => {
    this.props.validate?.();
    Object.values(this.shortcodeControls).forEach(control => {
      const validateFn = control?.innerWrappedControl?.validate ?? control?.validate;
      validateFn?.();
    });
  };

  handleMode = mode => {
    this.setState({ mode, pendingFocus: true });
    localStorage.setItem(MODE_STORAGE_KEY, mode);
  };

  // Change handler for the visual editor only. Its serializer trims trailing whitespace, while
  // a saved file ends with a newline (see `entryToRaw`), so the stored value can be "text\n"
  // while the editor reports "text". Keep the stored value's trailing whitespace on output that
  // has none of its own, so that loading an entry, or undoing an edit, gives back the saved
  // value instead of marking the entry as having unsaved changes. The same goes for the line
  // breaks a hand-written file often has between its front matter and its body ("\ntext\n").
  // Only line breaks are kept at the start, since leading spaces have a meaning in markdown.
  // The raw editor does not trim, and sends trailing whitespace mid-typing, so it keeps the
  // plain `onChange`.
  handleChange = newValue => {
    const { onChange } = this.props;
    const value = this.props.value ?? '';
    const leading = value.match(/^[\r\n]*/)[0];
    const trailing = value.slice(trimEnd(value).length);
    let nextValue = newValue;
    if (newValue) {
      if (!/^[\r\n]/.test(newValue)) nextValue = leading + nextValue;
      if (trimEnd(newValue) === newValue) nextValue += trailing;
    }
    if (nextValue !== value) {
      onChange(nextValue);
    }
  };

  processRef = ref => (this.ref = ref);

  setFocusReceived = () => {
    this.setState({ pendingFocus: false });
  };

  getAllowedModes = () => this.props.field.get('modes', List(['rich_text', 'raw'])).toArray();

  focus() {
    this.setState({ pendingFocus: true });
  }

  render() {
    const {
      onChange,
      onAddAsset,
      getAsset,
      value,
      classNameWrapper,
      field,
      getEditorComponents,
      getRemarkPlugins,
      resolveWidget,
      forID,
      fieldsErrors,
      onValidateObject,
      clearFieldErrors,
      parentIds,
      t,
      isDisabled,
    } = this.props;

    const { mode, pendingFocus } = this.state;
    const isEditorComponent = this.props.isEditorComponent;
    const isShowModeToggle = this.getAllowedModes().length > 1 && !isEditorComponent;
    const visualEditor = (
      <EditorProvider
        editorControl={this.props.editorControl || editorControl}
        editorComponents={getEditorComponents ? getEditorComponents() : Map()}
        fieldsErrors={fieldsErrors}
        onValidateObject={onValidateObject}
        clearFieldErrors={clearFieldErrors}
        parentIds={this.getStableParentIds(parentIds, forID)}
        registerShortcodeControl={this.registerShortcodeControl}
        unregisterShortcodeControl={this.unregisterShortcodeControl}
      >
        <div className="cms-editor-visual" ref={this.processRef}>
          <VisualEditor
            onChange={this.handleChange}
            onAddAsset={onAddAsset}
            isShowModeToggle={isShowModeToggle}
            onMode={this.handleMode}
            getAsset={getAsset}
            className={classNameWrapper}
            value={value}
            field={field}
            getEditorComponents={getEditorComponents}
            getRemarkPlugins={getRemarkPlugins}
            resolveWidget={resolveWidget}
            pendingFocus={pendingFocus && this.setFocusReceived}
            t={t}
            isDisabled={isDisabled}
          />
        </div>
      </EditorProvider>
    );
    const rawEditor = (
      <div className="cms-editor-raw" ref={this.processRef}>
        <RawEditor
          onChange={onChange}
          onAddAsset={onAddAsset}
          isShowModeToggle={isShowModeToggle}
          onMode={this.handleMode}
          getAsset={getAsset}
          className={classNameWrapper}
          value={value}
          field={field}
          pendingFocus={pendingFocus && this.setFocusReceived}
          t={t}
        />
      </div>
    );
    return mode === 'rich_text' ? visualEditor : rawEditor;
  }
}
