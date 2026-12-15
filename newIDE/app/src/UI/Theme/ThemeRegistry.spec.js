// @flow
import { getThemesForPlatform } from './ThemeRegistry';
const readThemeRegistry = require('../../../scripts/lib/ReadThemeRegistry');

describe('theme registry', () => {
  it('exposes the correct Material You identifier to the resource generator', () => {
    expect(readThemeRegistry()).toContainEqual({
      name: 'Material You',
      id: 'MaterialYouTheme',
    });
    expect(readThemeRegistry()).toContainEqual({
      name: 'Material You Black',
      id: 'MaterialYouBlackTheme',
    });
  });

  it('registers Material You for the web app with its light palette and rounder corners', () => {
    const materialYouTheme = getThemesForPlatform(true)['Material You'];

    expect(materialYouTheme.gdevelopTheme.uiRootClassName).toBe(
      'MaterialYouTheme'
    );
    expect(materialYouTheme.gdevelopTheme.palette.type).toBe('light');
    expect(materialYouTheme.gdevelopTheme.palette.primary).toBe('#6750A4');
    expect(materialYouTheme.muiThemeOptions.shape.borderRadius).toBe(16);
    expect(materialYouTheme.muiThemeOptions.palette.common.black).toBe(
      '#000000'
    );
  });

  it('registers Material You Black for web with a true-black dark palette', () => {
    const materialYouBlackTheme = getThemesForPlatform(true)[
      'Material You Black'
    ];

    expect(materialYouBlackTheme.gdevelopTheme.uiRootClassName).toBe(
      'MaterialYouBlackTheme'
    );
    expect(materialYouBlackTheme.gdevelopTheme.palette.type).toBe('dark');
    expect(materialYouBlackTheme.gdevelopTheme.palette.primary).toBe(
      '#D0BCFF'
    );
    expect(
      materialYouBlackTheme.gdevelopTheme.palette.canvasColor
    ).toBe('#000000');
    expect(materialYouBlackTheme.muiThemeOptions.shape.borderRadius).toBe(16);
  });

  it('does not expose Material You in the desktop app', () => {
    const desktopThemes = getThemesForPlatform(false);

    expect(Object.keys(desktopThemes)).toEqual([
      'GDevelop default Dark',
      'GDevelop default Light',
      'Blue Dark',
      'Nord',
      'Solarized Dark',
      'One Dark',
      'Rosé Pine',
      'Deep Blue',
    ]);
  });

  it('keeps the default light theme MUI shape unchanged', () => {
    expect(
      getThemesForPlatform(true)['GDevelop default Light'].muiThemeOptions.shape
    ).toBeUndefined();
  });
});
