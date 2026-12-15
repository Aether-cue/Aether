// @flow
import * as React from 'react';
import renderer from 'react-test-renderer';
import { I18nProvider } from '@lingui/react';
import ComingSoonLabel from './ComingSoonLabel';

describe('ComingSoonLabel', () => {
  it('renders in Spanish for a Spanish locale', () => {
    const tree = renderer
      .create(
        <I18nProvider language="es-ES" catalogs={{ 'es-ES': { messages: {} } }}>
          <ComingSoonLabel />
        </I18nProvider>
      )
      .toJSON();
    expect(tree).toBe('Próximamente');
  });

  it('renders in English for an English locale', () => {
    const tree = renderer
      .create(
        <I18nProvider language="en" catalogs={{ en: { messages: {} } }}>
          <ComingSoonLabel />
        </I18nProvider>
      )
      .toJSON();
    expect(tree).toBe('Coming soon');
  });
});
