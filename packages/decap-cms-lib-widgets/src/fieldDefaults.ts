import { List, Map } from 'immutable';
import isEmpty from 'lodash/isEmpty';

type Field = Map<string, unknown>;
type Fields = List<Field> | Field[];
// A registered widget's `default` is a value, or a function that receives the field.
type WidgetResolver = (name: string) => { default?: unknown } | null | undefined;

/**
 * The value a field gets from its widget when its config has no `default`, such as
 * `false` for the boolean widget, whose toggle shows as off without a value. Null when
 * the widget has none.
 */
export function getWidgetDefault(field: Field, resolveWidget: WidgetResolver): unknown {
  const widgetName = field.get('widget') as string;
  const widgetDefault = resolveWidget(widgetName)?.default;
  if (typeof widgetDefault !== 'function') {
    return widgetDefault ?? null;
  }
  try {
    return widgetDefault(field) ?? null;
  } catch (error) {
    console.error(`The default of widget "${widgetName}" failed:`, error);
    return null;
  }
}

/**
 * The value a new field starts with: the `default` in its config, or else its widget's.
 * An explicit `default: null` keeps the field empty.
 */
export function getFieldDefault(field: Field, resolveWidget: WidgetResolver): unknown {
  return field.has('default') ? field.get('default') : getWidgetDefault(field, resolveWidget);
}

/**
 * The values a new entry, or a new list item, starts with for the given fields.
 *
 * Config defaults create an object or a list item, and widget defaults then fill in its
 * other fields. Widget defaults alone fill in a required object, but never add an
 * optional object or a list item. `fromConfig` says whether any value came from a
 * `default` in the config.
 */
export function getFieldsDefaults(
  fields: Fields,
  resolveWidget: WidgetResolver,
  skipField: (field: Field) => boolean = () => false,
): { data: Record<string, unknown>; fromConfig: boolean } {
  let fromConfig = false;
  const data: Record<string, unknown> = {};

  fields.forEach((field: Field) => {
    if (skipField(field)) {
      return;
    }
    const name = field.get('name') as string;
    const subfields = field.get('field') || field.get('fields');
    const list = field.get('widget') === 'list';

    if (List.isList(subfields) || Map.isMap(subfields)) {
      const defaultValue = field.get('default', null);
      if (list && List.isList(defaultValue)) {
        data[name] = defaultValue;
        fromConfig = true;
        return;
      }
      const sub = getFieldsDefaults(
        List.isList(subfields) ? (subfields as List<Field>) : [subfields as Field],
        resolveWidget,
        skipField,
      );
      if (sub.fromConfig) {
        data[name] = list ? [sub.data] : sub.data;
        fromConfig = true;
      } else if (!list && field.get('required', true) !== false && !isEmpty(sub.data)) {
        data[name] = sub.data;
      }
      return;
    }

    const value = getFieldDefault(field, resolveWidget);
    if (value !== null) {
      data[name] = value;
      fromConfig = fromConfig || field.has('default');
    }
  });

  return { data, fromConfig };
}
