// @flow

import { getInitialPreferences } from '../MainFrame/Preferences/PreferencesProvider';
import { getAvailableLocales } from './Language';
import Window from './Window';
jest.mock('../locales/LocalesMetadata', () => [
  {
    languageCode: 'pt_PT',
    translationRatio: 0.46,
  },
  {
    languageCode: 'pt_BR',
    translationRatio: 0.95,
  },
  {
    languageCode: 'en',
    translationRatio: 0.04,
  },
  {
    languageCode: 'es_ES',
    translationRatio: 0.97,
  },
  {
    languageCode: 'fr_FR',
    translationRatio: 0.35,
  },
  {
    languageCode: 'fr_CA',
    translationRatio: 0.17,
  },
  {
    languageCode: 'ru_RU',
    translationRatio: 0.99,
  },
  {
    languageCode: 'zh_CN',
    translationRatio: 0.99,
  },
  {
    languageCode: 'zh_TW',
    translationRatio: 0.99,
  },
]);

// $FlowFixMe[underconstrained-implicit-instantiation]
const mockGetBrowserLanguageOrLocale = jest.fn();

jest.mock('./Language', () => {
  // $FlowFixMe[underconstrained-implicit-instantiation]
  const originalModule = jest.requireActual('./Language');

  return {
    __esModule: true,
    ...originalModule,
    getBrowserLanguageOrLocale: () => mockGetBrowserLanguageOrLocale(),
  };
});

const isInWebAppSpy = jest.spyOn(Window, 'isInWebApp');

beforeEach(() => {
  isInWebAppSpy.mockReturnValue(false);
});

describe('available locales', () => {
  test('limits the web app to English, Spanish, Russian, and Simplified Chinese', () => {
    expect(
      getAvailableLocales(true).map(
        localeMetadata => localeMetadata.languageCode
      )
    ).toEqual(['en', 'es_ES', 'ru_RU', 'zh_CN']);
  });

  test('keeps all locales available in the desktop app', () => {
    expect(
      getAvailableLocales(false).map(
        localeMetadata => localeMetadata.languageCode
      )
    ).toEqual([
      'pt_PT',
      'pt_BR',
      'en',
      'es_ES',
      'fr_FR',
      'fr_CA',
      'ru_RU',
      'zh_CN',
      'zh_TW',
    ]);
  });
});

describe('PreferencesProvider', () => {
  describe('getInitialPreferences', () => {
    describe('Browser with language', () => {
      test('return the only translated locale for this language, if good enough', () => {
        mockGetBrowserLanguageOrLocale.mockReturnValue('es');
        const preferences = getInitialPreferences();
        expect(preferences.language).toBe('es_ES');
      });

      test('return the best translated locale among the possible locales for this language, if good enough', () => {
        mockGetBrowserLanguageOrLocale.mockReturnValue('pt');
        const preferences = getInitialPreferences();
        expect(preferences.language).toBe('pt_BR');
      });

      test('return default if the best translated locale is not good enough', () => {
        mockGetBrowserLanguageOrLocale.mockReturnValue('fr');
        const preferences = getInitialPreferences();
        expect(preferences.language).toBe('en');
      });

      test('return default if there is no matching language or locale', () => {
        mockGetBrowserLanguageOrLocale.mockReturnValue('it');
        const preferences = getInitialPreferences();
        expect(preferences.language).toBe('en');
      });
    });

    describe('Browser with locale', () => {
      test('return locale if exact match exists and if translation ratio is good enough', () => {
        mockGetBrowserLanguageOrLocale.mockReturnValue('es_ES');
        const preferences = getInitialPreferences();
        expect(preferences.language).toBe('es_ES');
      });

      test('return locale if language match exists and if translation ratio is good enough', () => {
        mockGetBrowserLanguageOrLocale.mockReturnValue('es_US');
        const preferences = getInitialPreferences();
        expect(preferences.language).toBe('es_ES');
      });

      test('return default if language match exists but translation ratio is not good enough', () => {
        mockGetBrowserLanguageOrLocale.mockReturnValue('fr_BE');
        const preferences = getInitialPreferences();
        expect(preferences.language).toBe('en');
      });

      test('return default if exact match exists but translation ratio is not good enough', () => {
        mockGetBrowserLanguageOrLocale.mockReturnValue('pt_PT');
        const preferences = getInitialPreferences();
        expect(preferences.language).toBe('en');
      });

      test('return default if there is no matching locale', () => {
        mockGetBrowserLanguageOrLocale.mockReturnValue('it_IT');
        const preferences = getInitialPreferences();
        expect(preferences.language).toBe('en');
      });
    });

    describe('Web app language choices', () => {
      beforeEach(() => {
        isInWebAppSpy.mockReturnValue(true);
      });

      test('automatically selects Russian when the browser requests it', () => {
        mockGetBrowserLanguageOrLocale.mockReturnValue('ru_RU');
        const preferences = getInitialPreferences();
        expect(preferences.language).toBe('ru_RU');
      });

      test('uses Simplified Chinese for either Chinese browser locale', () => {
        mockGetBrowserLanguageOrLocale.mockReturnValue('zh_TW');
        const preferences = getInitialPreferences();
        expect(preferences.language).toBe('zh_CN');
      });

      test('falls back to English for a language not offered on the web app', () => {
        mockGetBrowserLanguageOrLocale.mockReturnValue('pt_BR');
        const preferences = getInitialPreferences();
        expect(preferences.language).toBe('en');
      });
    });
  });
});
