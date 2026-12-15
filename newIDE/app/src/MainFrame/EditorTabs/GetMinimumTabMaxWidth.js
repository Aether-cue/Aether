// @flow

/** Keep mobile web tab labels readable; other editor layouts are unchanged. */
export const getMinimumTabMaxWidth = (
  isSmall: boolean,
  isWebApp: boolean
): number => (isSmall ? (isWebApp ? 240 : 100) : 80);
