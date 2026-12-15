// @flow
import * as React from 'react';
import TestRenderer from 'react-test-renderer';
import Window from '../Utils/Window';
import { Toolbar } from './Toolbar';
import { ClosableTabs } from './ClosableTabs';
import { getMinimumTabMaxWidth } from '../MainFrame/EditorTabs/GetMinimumTabMaxWidth';

describe('Web editor horizontal scrolling', () => {
  afterEach(() => jest.restoreAllMocks());

  it.each([true, false])('preserves web=%s toolbar behavior', isWebApp => {
    jest.spyOn(Window, 'isInWebApp').mockReturnValue(isWebApp);
    const toolbar = TestRenderer.create(
      <Toolbar>
        <span>Control</span>
      </Toolbar>
    ).root.findByType('div');

    expect(toolbar.props.className.includes('web-mobile-scrollbar')).toBe(
      isWebApp
    );
    expect(toolbar.props.style.overflowX).toBe(isWebApp ? 'auto' : 'overlay');
    expect(toolbar.props.style.minWidth).toBe(isWebApp ? 0 : undefined);
  });

  it.each([true, false])('preserves web=%s tab scrolling', isWebApp => {
    jest.spyOn(Window, 'isInWebApp').mockReturnValue(isWebApp);
    const tabs = TestRenderer.create(
      <ClosableTabs renderTabs={() => null} />
    ).root.findByType('div');

    expect(tabs.props.className.includes('web-mobile-scrollbar')).toBe(
      isWebApp
    );
    expect(tabs.props.style.overflowX).toBe(isWebApp ? 'auto' : 'overlay');
    expect(tabs.props.style.minWidth).toBe(isWebApp ? 0 : undefined);
  });

  it('provides more room for tab names only on small web screens', () => {
    expect(getMinimumTabMaxWidth(true, true)).toBe(240);
    expect(getMinimumTabMaxWidth(true, false)).toBe(100);
    expect(getMinimumTabMaxWidth(false, true)).toBe(80);
    expect(getMinimumTabMaxWidth(false, false)).toBe(80);
  });
});
