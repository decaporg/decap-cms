import controlComponent from './BooleanControl';

function Widget(opts = {}) {
  return {
    name: 'boolean',
    controlComponent,
    // New entries store `false`, the value the toggle shows when it has none.
    default: false,
    ...opts,
  };
}

export const DecapCmsWidgetBoolean = { Widget, controlComponent };
export default DecapCmsWidgetBoolean;
