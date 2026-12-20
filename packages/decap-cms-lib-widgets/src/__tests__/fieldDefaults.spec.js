import { fromJS } from 'immutable';

import { getFieldDefault, getFieldsDefaults, getWidgetDefault } from '../fieldDefaults';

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
  return widgets[name];
}

function defaults(fields) {
  return getFieldsDefaults(fromJS(fields), resolveWidget).data;
}

function seo(required, titleDefault) {
  return {
    name: 'seo',
    widget: 'object',
    ...(required === false && { required }),
    fields: [
      { name: 'title', widget: 'string', ...(titleDefault && { default: titleDefault }) },
      { name: 'noindex', widget: 'boolean' },
    ],
  };
}

describe('fieldDefaults', () => {
  describe('getWidgetDefault', () => {
    it('should return the value, or call the function with the field', () => {
      expect(getWidgetDefault(fromJS({ widget: 'boolean' }), resolveWidget)).toBe(false);
      expect(getWidgetDefault(fromJS({ widget: 'counter', min: 5 }), resolveWidget)).toBe(5);
    });

    it('should return null for a widget without a default, or an unknown widget', () => {
      expect(getWidgetDefault(fromJS({ widget: 'string' }), resolveWidget)).toBeNull();
      expect(getWidgetDefault(fromJS({ widget: 'nope' }), () => undefined)).toBeNull();
    });

    it('should return null and log when the default function throws', () => {
      jest.spyOn(console, 'error').mockImplementation(() => {});
      expect(getWidgetDefault(fromJS({ widget: 'broken' }), resolveWidget)).toBeNull();
      expect(console.error).toHaveBeenCalledTimes(1);
      console.error.mockRestore();
    });
  });

  describe('getFieldDefault', () => {
    it.each([
      ['the config default over the widget one', { widget: 'boolean', default: true }, true],
      ['the widget default without a config one', { widget: 'boolean' }, false],
      ['null for an explicit `default: null`', { widget: 'boolean', default: null }, null],
    ])('should return %s', (_, field, expected) => {
      expect(getFieldDefault(fromJS(field), resolveWidget)).toBe(expected);
    });
  });

  describe('getFieldsDefaults', () => {
    it.each([
      [
        'widget defaults for fields without a config default',
        [
          { name: 'published', widget: 'boolean' },
          { name: 'title', widget: 'string' },
          { name: 'count', widget: 'counter', min: 5 },
        ],
        { published: false, count: 5 },
      ],
      [
        'config defaults over widget defaults, and nothing for `default: null`',
        [
          { name: 'published', widget: 'boolean', default: true },
          { name: 'hidden', widget: 'boolean', default: null },
        ],
        { published: true },
      ],
      ['widget defaults in a required object', [seo()], { seo: { noindex: false } }],
      ['no optional object for widget defaults alone', [seo(false)], {}],
      [
        'an optional object that has a config default, filled in with widget defaults',
        [seo(false, 'Title')],
        { seo: { title: 'Title', noindex: false } },
      ],
      [
        'a list item created by a config default, filled in with widget defaults',
        [
          {
            name: 'links',
            widget: 'list',
            fields: [
              { name: 'url', widget: 'string', default: 'https://example.com' },
              { name: 'external', widget: 'boolean' },
            ],
          },
        ],
        { links: [{ url: 'https://example.com', external: false }] },
      ],
      [
        'no list item for widget defaults alone',
        [
          {
            name: 'links',
            widget: 'list',
            fields: [{ name: 'url', widget: 'string' }, seo()],
          },
        ],
        {},
      ],
      [
        'the config default of a list',
        [{ name: 'tags', widget: 'list', field: { name: 'tag' }, default: ['a'] }],
        { tags: ['a'] },
      ],
    ])('should give %s', (_, fields, expected) => {
      expect(fromJS(defaults(fields)).toJS()).toEqual(expected);
    });

    it('should report whether a value came from the config', () => {
      const fromWidget = getFieldsDefaults(
        fromJS([{ name: 'a', widget: 'boolean' }]),
        resolveWidget,
      );
      const fromConfig = getFieldsDefaults(
        fromJS([{ name: 'a', widget: 'string', default: 'x' }]),
        resolveWidget,
      );
      expect(fromWidget.fromConfig).toBe(false);
      expect(fromConfig.fromConfig).toBe(true);
    });

    it('should skip the fields it is told to skip, at every level', () => {
      const fields = fromJS([
        { name: 'published', widget: 'boolean', i18n: 'none' },
        {
          name: 'post',
          widget: 'object',
          fields: [
            { name: 'draft', widget: 'boolean', i18n: 'none' },
            { name: 'pinned', widget: 'boolean' },
          ],
        },
      ]);
      function skip(field) {
        return field.get('i18n') === 'none';
      }
      expect(getFieldsDefaults(fields, resolveWidget, skip).data).toEqual({
        post: { pinned: false },
      });
    });

    it('should accept a plain array of fields', () => {
      expect(
        getFieldsDefaults([fromJS({ name: 'a', widget: 'boolean' })], resolveWidget).data,
      ).toEqual({ a: false });
    });
  });
});
