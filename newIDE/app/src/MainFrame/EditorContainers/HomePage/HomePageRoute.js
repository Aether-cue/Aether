// @flow
import type { RouteArguments } from '../../RouterContext';
import type { HomeTab } from './HomePageMenu';
import Window from '../../../Utils/Window';

export const getRequestedTab = (
  routeArguments: RouteArguments,
  isWebApp: boolean = Window.isInWebApp()
): HomeTab | null => {
  if (
    routeArguments['initial-dialog'] === 'asset-store' || // Compatibility with old links
    routeArguments['initial-dialog'] === 'store' // New way of opening the store
  ) {
    return isWebApp ? 'create' : 'shop';
  } else if (routeArguments['initial-dialog'] === 'downloads') {
    return isWebApp ? 'downloads' : null;
  } else if (
    [
      'games-dashboard',
      'build', // Compatibility with old links
      'create',
    ].includes(routeArguments['initial-dialog'])
  ) {
    return 'create';
  } else if (routeArguments['initial-dialog'] === 'education') {
    return isWebApp ? 'create' : 'team-view';
  } else if (routeArguments['initial-dialog'] === 'play') {
    return isWebApp ? 'create' : 'play';
  } else if (routeArguments['initial-dialog'] === 'learn') {
    return isWebApp ? 'create' : 'learn';
  }

  return null;
};
