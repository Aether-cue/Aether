// @flow
import { getRequestedTab } from './HomePageRoute';

describe('getRequestedTab', () => {
  it('opens the downloads section for the web app route', () => {
    expect(getRequestedTab({ 'initial-dialog': 'downloads' }, true)).toBe(
      'downloads'
    );
  });

  it('does not request the web downloads section in the native app', () => {
    expect(getRequestedTab({ 'initial-dialog': 'downloads' }, false)).toBe(
      null
    );
  });
});
