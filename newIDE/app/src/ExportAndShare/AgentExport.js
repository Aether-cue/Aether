// @flow
import * as React from 'react';
import { Trans } from '@lingui/macro';
import AlertMessage from '../UI/AlertMessage';
import Checkbox from '../UI/Checkbox';
import { Column, Line, Spacer } from '../UI/Grid';
import RaisedButton from '../UI/RaisedButton';
import Text from '../UI/Text';
import {
  BlobDownloadUrlHolder,
  openBlobDownloadUrl,
} from '../Utils/BlobDownloadUrlHolder';
import { archiveFiles } from '../Utils/BrowserArchiver';
import { createBrowserLocalProjectArchive } from '../ProjectsStorage/BrowserLocalStorageProvider/BrowserLocalProjectArchive';
import {
  getAgentBuildInstructions,
  getAgentExportTargetOptions,
} from './AgentExportUtils';
import { type AgentExportPlatform } from './AgentExportUtils';
import { type FileMetadata } from '../ProjectsStorage';

type Props = {|
  project: gdProject,
  platform: AgentExportPlatform,
  onSaveProject: () => Promise<?FileMetadata>,
  isSavingProject: boolean,
  isOnline: boolean,
|};

const getTargetLabel = (targetId: string): React.Node => {
  switch (targetId) {
    case 'winZip':
      return <Trans>Windows (ZIP file)</Trans>;
    case 'winExe':
      return <Trans>Windows (auto-installer file)</Trans>;
    case 'macZip':
      return <Trans>macOS (ZIP file)</Trans>;
    case 'linuxAppImage':
      return <Trans>Linux (AppImage)</Trans>;
    case 'androidApk':
      return <Trans>Android APK (installable)</Trans>;
    case 'androidAppBundle':
      return <Trans>Android App Bundle (AAB)</Trans>;
    case 'iosDevelopment':
      return <Trans>iOS development IPA</Trans>;
    case 'iosAppStore':
      return <Trans>iOS App Store IPA</Trans>;
    default:
      return targetId;
  }
};

const AgentExport = ({
  project,
  platform,
  onSaveProject,
  isSavingProject,
  isOnline,
}: Props): React.Node => {
  const targetOptions = getAgentExportTargetOptions(platform);
  const [selectedTargetIds, setSelectedTargetIds] = React.useState<
    Array<string>
  >([]);
  const [isPreparing, setIsPreparing] = React.useState<boolean>(false);
  const [agentPackage, setAgentPackage] = React.useState<?Blob>(null);
  const [errorMessage, setErrorMessage] = React.useState<?string>(null);

  const toggleTarget = (targetId: string, checked: boolean) => {
    setSelectedTargetIds(previousTargetIds =>
      checked
        ? previousTargetIds.includes(targetId)
          ? previousTargetIds
          : [...previousTargetIds, targetId]
        : previousTargetIds.filter(id => id !== targetId)
    );
    setAgentPackage(null);
    setErrorMessage(null);
  };

  const createPackage = async () => {
    setIsPreparing(true);
    setAgentPackage(null);
    setErrorMessage(null);
    try {
      await onSaveProject();
      const projectZip = await createBrowserLocalProjectArchive(project);
      const projectName = project.getName() || 'GDevelop project';
      const guide = getAgentBuildInstructions(
        projectName,
        platform,
        selectedTargetIds
      );
      const bundle = await archiveFiles({
        blobFiles: [
          {
            filePath: '/aether-agent-package/gdevelop-project.zip',
            blob: projectZip,
          },
        ],
        textFiles: [
          {
            filePath: '/aether-agent-package/BUILD_FOR_AGENT.md',
            text: guide,
          },
        ],
        basePath: '/aether-agent-package/',
        onProgress: () => {},
      });
      setAgentPackage(bundle);
    } catch (error) {
      console.error('Could not prepare the agent export package:', error);
      setErrorMessage(error && error.message ? error.message : String(error));
    } finally {
      setIsPreparing(false);
    }
  };

  const canPreparePackage =
    selectedTargetIds.length > 0 &&
    !isSavingProject &&
    !isPreparing;

  return (
    <Column noMargin>
      <Text size="block-title" align="center">
        <Trans>Export for agent</Trans>
      </Text>
      <Text align="center">
        <Trans>
          Choose the formats you want. Aether will download one ZIP containing
          the GDevelop project ZIP and a Markdown guide for an AI agent to build
          those formats.
        </Trans>
      </Text>
      <Spacer />
      <Column noMargin>
        {targetOptions.map(({ id }) => (
          <Checkbox
            key={id}
            id={`agent-export-target-${id}`}
            label={getTargetLabel(id)}
            checked={selectedTargetIds.includes(id)}
            onCheck={(event, checked) => toggleTarget(id, checked)}
            disabled={isPreparing}
          />
        ))}
      </Column>
      <Spacer />
      <Line justifyContent="center">
        {!agentPackage ? (
          <RaisedButton
            primary
            label={
              isPreparing ? (
                <Trans>Preparing project ZIP and agent guide...</Trans>
              ) : (
                <Trans>Prepare package for agent</Trans>
              )
            }
            onClick={createPackage}
            disabled={!canPreparePackage}
          />
        ) : (
          <BlobDownloadUrlHolder blob={agentPackage}>
            {downloadUrl => (
              <RaisedButton
                primary
                label={<Trans>Download agent package (ZIP + MD)</Trans>}
                disabled={!downloadUrl}
                onClick={() =>
                  openBlobDownloadUrl(downloadUrl, 'aether-agent-package.zip')
                }
              />
            )}
          </BlobDownloadUrlHolder>
        )}
      </Line>
      {isSavingProject && (
        <Text align="center" size="body2" color="secondary">
          <Trans>
            Wait for the project to finish saving before preparing the package.
          </Trans>
        </Text>
      )}
      {!isOnline && (
        <AlertMessage kind="info">
          <Trans>
            You are offline. Projects with only local resources can still be
            packaged, while remote resources require an internet connection.
          </Trans>
        </AlertMessage>
      )}
      {errorMessage && <AlertMessage kind="error">{errorMessage}</AlertMessage>}
      {agentPackage && (
        <AlertMessage kind="info">
          <Trans>
            Give this ZIP to your AI agent. It contains the project archive and
            BUILD_FOR_AGENT.md with the selected formats and build requirements.
          </Trans>
        </AlertMessage>
      )}
    </Column>
  );
};

export default AgentExport;
