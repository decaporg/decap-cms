/**
 * The values `branding.theme` can override, each exposed as a CSS custom
 * property. Defaults live in styles.js, as the fallback given to `themeVar`.
 *
 * `property` is the CSS property an override has to be valid for. The radius is
 * checked against one that takes a single length, because it is also used in
 * shorthands such as `border-radius: X X 0 0`.
 */
const THEME_TOKENS = {
  primary: { cssVar: '--decap-color-primary', property: 'color' },
  background: { cssVar: '--decap-color-background', property: 'color' },
  foreground: { cssVar: '--decap-color-foreground', property: 'color' },
  text: { cssVar: '--decap-color-text', property: 'color' },
  textLead: { cssVar: '--decap-color-text-lead', property: 'color' },
  activeBackground: { cssVar: '--decap-color-active-background', property: 'color' },
  borderRadius: { cssVar: '--decap-radius', property: 'padding-top' },
  fontFamily: { cssVar: '--decap-font-family', property: 'font-family' },
  'status.draft': { cssVar: '--decap-color-status-draft', property: 'color' },
  'status.in_review': { cssVar: '--decap-color-status-in-review', property: 'color' },
  'status.ready': { cssVar: '--decap-color-status-ready', property: 'color' },
};

export function themeVar(token, fallback) {
  return `var(${THEME_TOKENS[token].cssVar}, ${fallback})`;
}

function isValid(property, value) {
  if (typeof value !== 'string' || value.trim() === '') {
    return false;
  }
  return typeof CSS === 'undefined' || !CSS.supports || CSS.supports(property, value);
}

/**
 * Turn `branding.theme` into `[custom property, value]` pairs. A value the
 * browser can't use is skipped with a warning, so its default stays in place.
 */
export function getThemeOverrides(theme) {
  const { status, ...rest } = theme || {};
  const values = { ...rest };
  Object.entries(status || {}).forEach(([key, value]) => {
    values[`status.${key}`] = value;
  });

  return Object.entries(THEME_TOKENS).flatMap(([token, { cssVar, property }]) => {
    const value = values[token];
    if (value === undefined) {
      return [];
    }
    if (!isValid(property, value)) {
      console.warn(`Ignoring invalid value for 'branding.theme.${token}': ${value}`);
      return [];
    }
    return [[cssVar, value]];
  });
}
