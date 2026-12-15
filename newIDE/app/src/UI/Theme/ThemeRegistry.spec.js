// @flow
import { getThemesForPlatform } from './ThemeRegistry';
const readThemeRegistry = require('../../../scripts/lib/ReadThemeRegistry');

describe('theme registry', () => {
  it('exposes the correct Material You identifier to the resource generator', () => {
    expect(readThemeRegistry()).toContainEqual({
      name: 'Material You',
      id: 'MaterialYouTheme',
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
