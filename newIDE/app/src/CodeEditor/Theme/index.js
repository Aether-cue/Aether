// @flow
import TomorrowNight from './TomorrowNight';
import Monokai from './Monokai';
import Tomorrow from './Tomorrow';
import SolarizedDark from './SolarizedDark';
import SolarizedLight from './SolarizedLight';
import VibrantInk from './VibrantInk';
import GitHub from './GitHub';
import NordDark from './NordDark';
import OneDark from './OneDark';
import RosePine from './RosePine';
import MaterialYou from './MaterialYou';
import MaterialYouBlack from './MaterialYouBlack';

type CodeEditorTheme = {|
  name: string,
  themeName: string,
  themeData?: any,
|};

// Want to add a new theme? Grab a theme made for Visual Studio Code (Monaco Editor)
// (for example on https://bitwiser.in/monaco-themes/). Copy an existing file (like Monokai.js),
// replace themeData, update the name, and finally add it to this list
// (+import it at the top of the file):
const themes: Array<CodeEditorTheme> = [
  // Built-in Monaco editor themes
  {
    name: 'Visual Studio',
    themeName: 'vs',
  },
  {
    name: 'Visual Studio Dark',
    themeName: 'vs-dark',
  },
  // Third parties themes
  GitHub,
  Monokai,
  SolarizedDark,
  SolarizedLight,
  Tomorrow,
  TomorrowNight,
  VibrantInk,
  NordDark,
  OneDark,
  RosePine,
];

export const getAllThemes = (): Array<CodeEditorTheme> => themes;

// The web-only UI theme is authoritative while selected. Keep the previous
// code-editor preference untouched so changing back restores it immediately.
export const getEffectiveCodeEditorThemeName = ({
  isWebApp,
  uiThemeName,
  codeEditorThemeName,
}: {|
  isWebApp: boolean,
  uiThemeName: string,
  codeEditorThemeName: string,
|}): string => {
  if (isWebApp && uiThemeName === 'Material You') return MaterialYou.themeName;
  if (isWebApp && uiThemeName === 'Material You Black')
    return MaterialYouBlack.themeName;
  return codeEditorThemeName;
};

export const getThemesForRegistration = (
  isWebApp: boolean
): Array<CodeEditorTheme> =>
  isWebApp ? [...themes, MaterialYou, MaterialYouBlack] : themes;

export const materialYouCodeEditorTheme = MaterialYou;
export const materialYouBlackCodeEditorTheme = MaterialYouBlack;
