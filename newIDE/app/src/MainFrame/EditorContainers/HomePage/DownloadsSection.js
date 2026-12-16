// @flow
import * as React from 'react';
import SectionContainer, { SectionRow } from './SectionContainer';
import { ColumnStackLayout } from '../../../UI/Layout';
import Paper from '../../../UI/Paper';
import Text from '../../../UI/Text';
import RaisedButton from '../../../UI/RaisedButton';

const styles = {
  card: {
    display: 'flex',
    width: '100%',
    maxWidth: 720,
    minHeight: 300,
    padding: 24,
    alignSelf: 'center',
  },
  icon: {
    width: 72,
    height: 72,
    objectFit: 'contain',
  },
};

type Props = {|
  deferredInstallPrompt: any,
  isPwaInstalled: boolean,
  installStatus: ?string,
  onInstallPromptConsumed: () => void,
  onInstallStatusChange: string => void,
|};

const DownloadsSection = ({
  deferredInstallPrompt,
  isPwaInstalled,
  installStatus,
  onInstallPromptConsumed,
  onInstallStatusChange,
}: Props): React.Node => {
  const onInstall = async () => {
    if (isPwaInstalled) return;
    if (!deferredInstallPrompt) {
      onInstallStatusChange(
        'Para instalarla, abre el menú del navegador y elige “Instalar aplicación” o “Añadir a pantalla de inicio”. En iPhone o iPad: Compartir → Añadir a pantalla de inicio.'
      );
      return;
    }

    try {
      await deferredInstallPrompt.prompt();
      const choice = await deferredInstallPrompt.userChoice;
      onInstallStatusChange(
        choice.outcome === 'accepted'
          ? 'Aether se está instalando en este dispositivo.'
          : 'Puedes instalar Aether después desde el menú del navegador.'
      );
    } catch (error) {
      console.warn('Unable to open the Aether installation prompt:', error);
      onInstallStatusChange(
        'No se pudo abrir el diálogo. Usa el menú del navegador para instalar Aether; en iPhone o iPad, elige Compartir → Añadir a pantalla de inicio.'
      );
    }
    onInstallPromptConsumed();
  };

  return (
    <SectionContainer
      title="Instalar Aether"
      subtitleText="Añade Aether a tu dispositivo como aplicación web (PWA)."
    >
      <SectionRow>
        <Paper background="medium" variant="outlined" style={styles.card}>
          <ColumnStackLayout alignItems="flex-start" expand noMargin>
            <img src="res/aether-icon.svg" alt="Aether" style={styles.icon} />
            <Text size="title" noMargin>
              Aether como aplicación web
            </Text>
            <Text>
              Añade el editor a la pantalla de inicio para abrirlo como una
              aplicación y tenerlo a mano en este dispositivo.
            </Text>
            <RaisedButton
              primary
              label={
                isPwaInstalled
                  ? 'Aether ya está instalada'
                  : 'Instalar Aether como app web'
              }
              onClick={onInstall}
              disabled={isPwaInstalled}
            />
            <Text size="body-small" color="secondary">
              {installStatus ||
                'Si no aparece el diálogo, usa el menú del navegador. En iPhone o iPad: Compartir → Añadir a pantalla de inicio.'}
            </Text>
          </ColumnStackLayout>
        </Paper>
      </SectionRow>
    </SectionContainer>
  );
};

export default DownloadsSection;
