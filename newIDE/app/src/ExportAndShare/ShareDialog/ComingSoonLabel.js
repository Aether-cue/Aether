// @flow
import * as React from 'react';
import { t } from '@lingui/macro';
import { I18n } from '@lingui/react';

const ComingSoonLabel = (): React.Node => (
  <I18n>
    {({ i18n }) =>
      i18n.language.toLowerCase().startsWith('es')
        ? 'Próximamente'
        : i18n._(t`Coming soon`)
    }
  </I18n>
);

export default ComingSoonLabel;
