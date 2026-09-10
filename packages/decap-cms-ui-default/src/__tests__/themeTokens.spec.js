import { getThemeOverrides, themeVar } from '../themeTokens';

describe('themeTokens', () => {
  beforeEach(() => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    delete global.CSS;
    jest.restoreAllMocks();
  });

  it('references a custom property with the default as fallback', () => {
    expect(themeVar('primary', '#3a69c7')).toBe('var(--decap-color-primary, #3a69c7)');
  });

  it('has no overrides without a theme', () => {
    expect(getThemeOverrides(undefined)).toEqual([]);
    expect(getThemeOverrides({})).toEqual([]);
  });

  it('returns only the values that are set, including nested statuses', () => {
    expect(getThemeOverrides({ primary: '#112f4e', status: { in_review: 'rgb(1 2 3)' } })).toEqual([
      ['--decap-color-primary', '#112f4e'],
      ['--decap-color-status-in-review', 'rgb(1 2 3)'],
    ]);
    expect(console.warn).not.toHaveBeenCalled();
  });

  it('ignores unknown keys', () => {
    expect(getThemeOverrides({ neonGlow: '#ff00ff', status: { stale: '#fff' } })).toEqual([]);
  });

  it('skips empty and non-string values with a warning', () => {
    expect(getThemeOverrides({ primary: ' ', text: null, borderRadius: 5 })).toEqual([]);
    expect(console.warn).toHaveBeenCalledTimes(3);
  });

  it('skips values the browser does not support and keeps the others', () => {
    global.CSS = { supports: jest.fn((property, value) => value !== 'blurple') };

    expect(
      getThemeOverrides({ primary: 'blurple', borderRadius: '8px', fontFamily: 'Georgia' }),
    ).toEqual([
      ['--decap-radius', '8px'],
      ['--decap-font-family', 'Georgia'],
    ]);
    expect(console.warn).toHaveBeenCalledWith(
      "Ignoring invalid value for 'branding.theme.primary': blurple",
    );
    expect(global.CSS.supports.mock.calls).toEqual([
      ['color', 'blurple'],
      ['padding-top', '8px'],
      ['font-family', 'Georgia'],
    ]);
  });
});
