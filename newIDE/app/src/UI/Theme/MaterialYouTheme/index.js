import { createGdevelopTheme } from '../CreateTheme';

import styles from './MaterialYouThemeVariables.json';
import './MaterialYouThemeVariables.css';
import './MaterialYouOverrides.css';

export default createGdevelopTheme({
  styles,
  rootClassNameIdentifier: 'MaterialYouTheme',
  paletteType: 'light',
  gdevelopIconsCSSFilter: null,
  cornerRadius: 16,
});
