// @flow

// Material 3 dark color roles for the OLED-black web editor theme.
const themeData = {
  base: 'vs-dark',
  inherit: true,
  rules: [
    { token: 'comment', foreground: 'CAC4D0', fontStyle: 'italic' },
    { token: 'keyword', foreground: 'D0BCFF' },
    { token: 'keyword.control', foreground: 'D0BCFF' },
    { token: 'string', foreground: 'A8D5BA' },
    { token: 'number', foreground: 'F2B8B5' },
    { token: 'number.float', foreground: 'F2B8B5' },
    { token: 'type', foreground: '80CBC4' },
    { token: 'identifier', foreground: 'E6E0E9' },
    { token: 'delimiter', foreground: 'CAC4D0' },
  ],
  colors: {
    'editor.foreground': '#E6E0E9',
    'editor.background': '#000000',
    'scrollbar.shadow': '#00000000',
    'scrollbarSlider.background': '#938F9966',
    'scrollbarSlider.hoverBackground': '#CAC4D0AA',
    'scrollbarSlider.activeBackground': '#D0BCFFAA',
    'editorGutter.background': '#000000',
    'editorOverviewRuler.background': '#141218',
    'editorOverviewRuler.border': '#48454E',
    'editor.selectionBackground': '#4F378B',
    'editor.inactiveSelectionBackground': '#4A4458',
    'editor.selectionHighlightBackground': '#4A4458',
    'editor.lineHighlightBackground': '#141218',
    'editorLineNumber.foreground': '#938F99',
    'editorLineNumber.activeForeground': '#D0BCFF',
    'editorCursor.foreground': '#D0BCFF',
    'editorWhitespace.foreground': '#48454E',
    'editorIndentGuide.background': '#2B2930',
    'editorIndentGuide.activeBackground': '#938F99',
    'editorWidget.background': '#141218',
    'editorWidget.foreground': '#E6E0E9',
    'editorWidget.border': '#48454E',
    'editorWidget.resizeBorder': '#D0BCFF',
    'editorSuggestWidget.background': '#141218',
    'editorSuggestWidget.foreground': '#E6E0E9',
    'editorSuggestWidget.border': '#48454E',
    'editorSuggestWidget.selectedBackground': '#4F378B',
    'editorSuggestWidget.highlightForeground': '#D0BCFF',
  },
};

// eslint-disable-next-line import/no-anonymous-default-export
export default {
  name: 'Material You Black',
  themeName: 'material-you-black',
  themeData,
};
