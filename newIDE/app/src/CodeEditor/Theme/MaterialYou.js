// @flow

// Material 3 light color roles, aligned with the editor's Material You theme.
// Token foreground colors omit the # as required by Monaco.
const themeData = {
  base: 'vs',
  inherit: true,
  rules: [
    { token: 'comment', foreground: '625B71', fontStyle: 'italic' },
    { token: 'keyword', foreground: '6750A4' },
    { token: 'keyword.control', foreground: '6750A4' },
    { token: 'string', foreground: '386A20' },
    { token: 'number', foreground: '7D5260' },
    { token: 'number.float', foreground: '7D5260' },
    { token: 'type', foreground: '006A6A' },
    { token: 'identifier', foreground: '1D1B20' },
    { token: 'delimiter', foreground: '49454F' },
  ],
  colors: {
    'editor.foreground': '#1D1B20',
    'editor.background': '#FFFBFE',
    // This only removes Monaco's own viewport-edge shadow. The visible bands
    // around JsCodeEvent are its inline header/footer, fixed independently by
    // the web Material You event-sheet override.
    'scrollbar.shadow': '#00000000',
    'scrollbarSlider.background': '#938F9966',
    'scrollbarSlider.hoverBackground': '#625B71AA',
    'scrollbarSlider.activeBackground': '#6750A4AA',
    'editorGutter.background': '#FFFBFE',
    'editorOverviewRuler.background': '#F3EDF7',
    'editorOverviewRuler.border': '#CAC4D0',
    'editor.selectionBackground': '#EADDFF',
    'editor.inactiveSelectionBackground': '#E8DEF8',
    'editor.selectionHighlightBackground': '#E8DEF8',
    'editor.lineHighlightBackground': '#F3EDF7',
    'editorLineNumber.foreground': '#79747E',
    'editorLineNumber.activeForeground': '#6750A4',
    'editorCursor.foreground': '#6750A4',
    'editorWhitespace.foreground': '#CAC4D0',
    'editorIndentGuide.background': '#E7E0EC',
    'editorIndentGuide.activeBackground': '#79747E',
    'editorWidget.background': '#F3EDF7',
    'editorWidget.foreground': '#1D1B20',
    'editorWidget.border': '#CAC4D0',
    'editorWidget.resizeBorder': '#6750A4',
    'editorSuggestWidget.background': '#F3EDF7',
    'editorSuggestWidget.foreground': '#1D1B20',
    'editorSuggestWidget.border': '#CAC4D0',
    'editorSuggestWidget.selectedBackground': '#EADDFF',
    'editorSuggestWidget.highlightForeground': '#6750A4',
  },
};

// eslint-disable-next-line import/no-anonymous-default-export
export default {
  name: 'Material You',
  themeName: 'material-you',
  themeData,
};
