// @flow
import * as React from 'react';
import ShallowRenderer from 'react-test-renderer/shallow';
import { getTabsToDisplay, HomePageMenu } from './HomePageMenu';
import HomePageMenuBar from './HomePageMenuBar';
import Window from '../../../Utils/Window';
import * as Responsive from '../../../UI/Responsive/ResponsiveWindowMeasurer';
import { isNativeMobileApp } from '../../../Utils/Platform';
import { limitsForStudentUser } from '../../../fixtures/GDevelopServicesTestData';

jest.mock('../../../Utils/Platform');
const mockFn = (fn: Function): JestMockFn<any, any> => fn;

const descendants = (node: any): any[] => {
  if (!React.isValidElement(node)) return [];
  return [
    node,
    ...React.Children.toArray(node.props.children).flatMap(descendants),
  ];
};

describe('HomePageMenu', () => {
  describe('Aether PWA install navigation', () => {
    afterEach(() => jest.restoreAllMocks());

    it.each([
      ['desktop', false, false],
      ['medium screen', false, true],
      ['mobile', true, false],
    ])(
      'shows the web PWA install navigation on %s',
      (size, isMobile, isMediumScreen) => {
        mockFn(isNativeMobileApp).mockReturnValue(false);
        jest.spyOn(Window, 'isInWebApp').mockReturnValue(true);
        const setActiveTab = jest.fn();
        jest.spyOn(Responsive, 'useResponsiveWindowSize').mockReturnValue({
          isMobile,
          isMediumScreen,
        });
        const parentRenderer = new ShallowRenderer();
        parentRenderer.render(
          <HomePageMenu
            activeTab="create"
            setActiveTab={setActiveTab}
            onOpenPreferences={() => {}}
            onOpenAbout={() => {}}
          />
        );
        const parentTree = descendants(parentRenderer.getRenderOutput());
        const menuBar = parentTree.find(
          element => element.type === HomePageMenuBar
        );
        expect(menuBar).toBeTruthy();

        const barRenderer = new ShallowRenderer();
        barRenderer.render(menuBar);
        const action = descendants(barRenderer.getRenderOutput()).find(
          element => element.props.id === 'install-aether-pwa'
        );
        expect(action).toBeTruthy();
        if (!isMobile) expect(action.props.hideLabel).toBe(isMediumScreen);
        action.props.onClick();
        expect(setActiveTab).toHaveBeenCalledWith('downloads');
      }
    );

    it.each([
      ['desktop', false, false],
      ['medium screen', false, true],
      ['mobile', true, false],
    ])(
      'marks downloads as selected on %s',
      (size, isMobile, isMediumScreen) => {
        mockFn(isNativeMobileApp).mockReturnValue(false);
        jest.spyOn(Window, 'isInWebApp').mockReturnValue(true);
        jest.spyOn(Responsive, 'useResponsiveWindowSize').mockReturnValue({
          isMobile,
          isMediumScreen,
        });
        const parentRenderer = new ShallowRenderer();
        parentRenderer.render(
          <HomePageMenu
            activeTab="downloads"
            setActiveTab={() => {}}
            onOpenPreferences={() => {}}
            onOpenAbout={() => {}}
          />
        );
        const menuBar = descendants(parentRenderer.getRenderOutput()).find(
          element => element.type === HomePageMenuBar
        );
        const barRenderer = new ShallowRenderer();
        barRenderer.render(menuBar);
        const action = descendants(barRenderer.getRenderOutput()).find(
          element => element.props.id === 'install-aether-pwa'
        );
        expect(action).toBeTruthy();
        if (isMobile) {
          expect(action.props.selected).toBe(true);
        } else {
          expect(action.props.isActive).toBe(true);
        }
      }
    );

    it('does not show the web PWA install action in the native app', () => {
      jest.spyOn(Window, 'isInWebApp').mockReturnValue(false);
      const renderer = new ShallowRenderer();
      renderer.render(
        <HomePageMenu
          activeTab="create"
          setActiveTab={() => {}}
          onOpenPreferences={() => {}}
          onOpenAbout={() => {}}
        />
      );
      const menuBar = descendants(renderer.getRenderOutput()).find(
        element => element.type === HomePageMenuBar
      );
      expect(menuBar.props.buttons.map(button => button.id)).not.toContain(
        'install-aether-pwa'
      );
    });
  });

  describe('getTabsToDisplay', () => {
    beforeEach(() => {
      mockFn(isNativeMobileApp).mockReset();
    });

    test('Default desktop user', () => {
      mockFn(isNativeMobileApp).mockReturnValue(false);

      const tabs = getTabsToDisplay({ limits: null, isWebApp: false });

      expect(tabs.map(tab => tab.tab)).toEqual([
        'learn',
        'create',
        'play',
        'shop',
        'team-view',
      ]);
    });

    test('Desktop user student', () => {
      mockFn(isNativeMobileApp).mockReturnValue(false);

      const tabs = getTabsToDisplay({
        limits: limitsForStudentUser,
        isWebApp: false,
      });

      expect(tabs.map(tab => tab.tab)).toEqual(['learn', 'create']);
    });

    test('Default mobile user', () => {
      mockFn(isNativeMobileApp).mockReturnValue(true);

      const tabs = getTabsToDisplay({ limits: null, isWebApp: false });

      expect(tabs.map(tab => tab.tab)).toEqual([
        'learn',
        'create',
        'play',
        'shop',
      ]);
    });

    test('Mobile student user', () => {
      mockFn(isNativeMobileApp).mockReturnValue(true);

      const tabs = getTabsToDisplay({
        limits: limitsForStudentUser,
        isWebApp: false,
      });

      expect(tabs.map(tab => tab.tab)).toEqual(['learn', 'create']);
    });

    test('Web app only displays create', () => {
      mockFn(isNativeMobileApp).mockReturnValue(false);

      const tabs = getTabsToDisplay({ limits: null, isWebApp: true });

      expect(tabs.map(tab => tab.tab)).toEqual(['create']);
    });
  });
});
