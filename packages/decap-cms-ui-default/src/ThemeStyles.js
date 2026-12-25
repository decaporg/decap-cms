import { useLayoutEffect } from 'react';
import PropTypes from 'prop-types';

import { getThemeOverrides } from './themeTokens';

/**
 * Applies `branding.theme` as CSS custom properties on the root element.
 *
 * They are set one by one rather than written into a stylesheet, so the browser
 * parses each value on its own and a malformed one can't affect other rules.
 */
function ThemeStyles({ theme }) {
  useLayoutEffect(() => {
    const { style } = document.documentElement;
    const overrides = getThemeOverrides(theme);
    overrides.forEach(([cssVar, value]) => style.setProperty(cssVar, value));

    return () => overrides.forEach(([cssVar]) => style.removeProperty(cssVar));
  }, [theme]);

  return null;
}

ThemeStyles.propTypes = {
  theme: PropTypes.object,
};

export default ThemeStyles;
