import { DecapCmsWidgetBoolean } from '../';

describe('DecapCmsWidgetBoolean', () => {
  it('should give new entries the value the control shows when empty', () => {
    const widget = DecapCmsWidgetBoolean.Widget();
    expect(widget.default).toBe(false);
    expect(widget.default).toBe(DecapCmsWidgetBoolean.controlComponent.defaultProps.value);
  });
});
