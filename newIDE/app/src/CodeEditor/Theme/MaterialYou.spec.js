// @flow
import {
  getAllThemes,
  getEffectiveCodeEditorThemeName,
  getThemesForRegistration,
  materialYouCodeEditorTheme,
} from './index';

describe('Material You code editor theme', () => {
  const selection = {
    isWebApp: true,
    uiThemeName: 'Material You',
    codeEditorThemeName: 'vs-dark',
  };

  it('follows the web UI theme without changing the saved preference', () => {
    expect(getEffectiveCodeEditorThemeName(selection)).toBe('material-you');
    expect(selection.codeEditorThemeName).toBe('vs-dark');
    expect(
      getEffectiveCodeEditorThemeName({
        ...selection,
        uiThemeName: 'GDevelop default Dark',
      })
    ).toBe('vs-dark');
    expect(
      getEffectiveCodeEditorThemeName({
        ...selection,
        uiThemeName: 'GDevelop default Light',
        codeEditorThemeName: 'monokai',
      })
    ).toBe('monokai');
  });

  it('does not change the desktop theme even if it sees the web preference', () => {
    expect(
      getEffectiveCodeEditorThemeName({ ...selection, isWebApp: false })
    ).toBe('vs-dark');
    expect(getThemesForRegistration(false)).not.toContain(
      materialYouCodeEditorTheme
    );
    expect(getAllThemes()).not.toContain(materialYouCodeEditorTheme);
  });

  it('registers Material You for web Monaco with a readable light palette', () => {
    expect(getThemesForRegistration(true)).toContain(
      materialYouCodeEditorTheme
    );
    expect(materialYouCodeEditorTheme.themeData).toMatchObject({
      base: 'vs',
      inherit: true,
      colors: {
        'editor.foreground': '#1D1B20',
        'editor.background': '#FFFBFE',
        'scrollbar.shadow': '#00000000',
        'scrollbarSlider.background': '#938F9966',
        'editorGutter.background': '#FFFBFE',
        'editorOverviewRuler.background': '#F3EDF7',
        'editor.selectionBackground': '#EADDFF',
        'editorCursor.foreground': '#6750A4',
        'editorSuggestWidget.background': '#F3EDF7',
      },
    });
  });
});
