import { createGdevelopTheme } from '../CreateTheme';

import styles from './MaterialYouBlackThemeVariables.json';
import './MaterialYouBlackThemeVariables.css';
import '../MaterialYouTheme/MaterialYouOverrides.css';
import '../MaterialYouTheme/MaterialYouAdditional.css';
import './MaterialYouBlackThemeOverrides.css';

export default createGdevelopTheme({
  styles,
  rootClassNameIdentifier: 'MaterialYouBlackTheme',
  paletteType: 'dark',
  gdevelopIconsCSSFilter: null,
  cornerRadius: 16,
});
