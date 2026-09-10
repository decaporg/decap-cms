import { render } from '@testing-library/react';

import { GlobalStyles, ThemeStyles, colors, colorsRaw } from '../index';

const root = document.documentElement;

describe('ThemeStyles', () => {
  it('leaves the root element alone without a theme', () => {
    render(<ThemeStyles />);

    expect(root.style).toHaveLength(0);
  });

  it('sets overrides, and removes them when the theme changes or unmounts', () => {
    const { rerender, unmount } = render(<ThemeStyles theme={{ primary: 'red', text: 'blue' }} />);
    expect(root.style.getPropertyValue('--decap-color-primary')).toBe('red');
    expect(root.style.getPropertyValue('--decap-color-text')).toBe('blue');

    rerender(<ThemeStyles theme={{ primary: 'green' }} />);
    expect(root.style.getPropertyValue('--decap-color-primary')).toBe('green');
    expect(root.style.getPropertyValue('--decap-color-text')).toBe('');

    unmount();
    expect(root.style).toHaveLength(0);
  });
});

describe('themed styles', () => {
  it('fall back to the default palette', () => {
    expect(colors.active).toBe(`var(--decap-color-primary, ${colorsRaw.blue})`);
    expect(colors.background).toBe(`var(--decap-color-background, ${colorsRaw.grayLight})`);
    expect(colors.foreground).toBe(`var(--decap-color-foreground, ${colorsRaw.white})`);
    expect(colors.textLead).toBe(`var(--decap-color-text-lead, ${colorsRaw.grayDark})`);
  });

  it('keep the focus ring width independent of the theme radius', () => {
    render(<GlobalStyles />);

    const css = Array.from(document.styleSheets)
      .flatMap(sheet => Array.from(sheet.cssRules))
      .map(rule => rule.cssText)
      .join('\n');
    expect(css).toMatch(/:focus\s*{\s*outline: -webkit-focus-ring-color auto 5px/);
  });
});
