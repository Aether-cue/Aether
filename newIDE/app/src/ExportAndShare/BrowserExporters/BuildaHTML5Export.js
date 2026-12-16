// @flow
import * as React from 'react';
import { Trans } from '@lingui/macro';
import AlertMessage from '../../UI/AlertMessage';
import { Column, Line, Spacer } from '../../UI/Grid';
import RaisedButton from '../../UI/RaisedButton';
import Text from '../../UI/Text';
import Checkbox from '../../UI/Checkbox';
import TextField from '../../UI/TextField';
import FlatButton from '../../UI/FlatButton';
import Window from '../../Utils/Window';
import {
  BlobDownloadUrlHolder,
  openBlobDownloadUrl,
} from '../../Utils/BlobDownloadUrlHolder';
import { browserHTML5ExportPipeline } from './BrowserHTML5Export';
import {
  type ExportFlowProps,
  type ExportPipeline,
  type ExportPipelineContext,
  type HeaderProps,
} from '../ExportPipeline.flow';
import { adaptBuildaExportFiles } from './BuildaHTML5ExportUtils';
import { createBuildaPublisherKit } from './BuildaPublishKit';

type ExportState = {|
  gameTitle: string,
  cloudVariableNames: Array<string>,
|};
type ExportOutput = any;
type ResourcesDownloadOutput = any;
type CompressionOutput = Blob;

const browserHTML5ExportPipelineWithAny: any = browserHTML5ExportPipeline;

const getGlobalVariableNames = (project: gdProject): Array<string> => {
  const variables = project.getVariables();
  const names = [];
  for (let index = 0; index < variables.count(); index++) {
    names.push(variables.getNameAt(index));
  }
  return names;
};

const BuildaExportHeader = ({
  project,
  exportState,
  updateExportState,
  isExporting,
}: HeaderProps<ExportState>): React.Node => {
  const variableNames = getGlobalVariableNames(project);
  const selectedNames = new Set(exportState.cloudVariableNames);
  const selectedCount = variableNames.filter(name => selectedNames.has(name))
    .length;
  const isAllSelected =
    variableNames.length > 0 && selectedCount === variableNames.length;
  const isPartiallySelected =
    selectedCount > 0 && selectedCount < variableNames.length;

  const updateSelectedVariable = (name: string, checked: boolean) => {
    updateExportState(previousState => ({
      ...previousState,
      cloudVariableNames: checked
        ? previousState.cloudVariableNames.includes(name)
          ? previousState.cloudVariableNames
          : [...previousState.cloudVariableNames, name]
        : previousState.cloudVariableNames.filter(
            variableName => variableName !== name
          ),
    }));
  };

  return (
    <Column noMargin>
      <Text align="center">
        <Trans>
          Prepare an HTML5 game package for Builda. Choose the game name and
          which global variables, if any, should be saved in the player’s cloud.
        </Trans>
      </Text>
      <TextField
        value={exportState.gameTitle}
        onChange={(event, gameTitle) =>
          updateExportState(previousState => ({
            ...previousState,
            gameTitle,
          }))
        }
        floatingLabelText={<Trans>Game name for Builda</Trans>}
        helperMarkdownText="This title is used for the Builda draft. The publishing kit will let you sign in with the Builda CLI."
        required
        fullWidth
        maxLength={100}
        disabled={isExporting}
        id="builda-game-title"
      />
      <Spacer />
      <Text align="center">
        <Trans>
          Variables are active in the game regardless of this choice. Only
          checked variables are restored and saved between sessions.
        </Trans>
      </Text>
      <Line justifyContent="center">
        <Checkbox
          id="builda-select-all-global-variables"
          label={<Trans>Select all global variables for cloud saves</Trans>}
          checked={isAllSelected}
          indeterminate={isPartiallySelected}
          onCheck={(event, checked) =>
            updateExportState(previousState => ({
              ...previousState,
              cloudVariableNames: checked ? variableNames : [],
            }))
          }
          disabled={isExporting || variableNames.length === 0}
        />
      </Line>
      {variableNames.length ? (
        <div style={{ maxHeight: 240, overflowY: 'auto' }}>
          {variableNames.map((name, index) => (
            <Checkbox
              key={name}
              id={`builda-global-variable-${index}`}
              label={<Text>{name}</Text>}
              checked={selectedNames.has(name)}
              onCheck={(event, checked) =>
                updateSelectedVariable(name, checked)
              }
              disabled={isExporting}
            />
          ))}
        </div>
      ) : (
        <Text align="center" size="body2" color="secondary">
          <Trans>This project has no global variables to select.</Trans>
        </Text>
      )}
      <Text align="center" size="body2" color="secondary">
        <Trans>
          Selected for cloud saves: {selectedCount} of {variableNames.length}.
          The private save is limited to 32 KB per player.
        </Trans>
      </Text>
      {selectedCount === 0 && variableNames.length > 0 && (
        <AlertMessage kind="info">
          <Trans>
            None are selected by default. The game starts with project defaults
            and does not save global variables; any previous global-variable
            cloud save is removed when the game starts.
          </Trans>
        </AlertMessage>
      )}
    </Column>
  );
};

const BuildaExportFlow = ({
  disabled,
  launchExport,
  isExporting,
  exportStep,
}: ExportFlowProps): React.Node | null =>
  exportStep !== 'done' ? (
    <Line justifyContent="center">
      <RaisedButton
        label={
          isExporting ? (
            <Trans>Preparing the Builda package...</Trans>
          ) : (
            <Trans>Prepare Builda upload ZIP</Trans>
          )
        }
        primary
        id="launch-export-browser-builda-html5-button"
        onClick={launchExport}
        disabled={disabled || isExporting}
      />
    </Line>
  ) : null;

const BuildaDoneFooter = ({
  compressionOutput,
  exportState,
}: {|
  compressionOutput: Blob,
  exportState: ExportState,
|}): React.Node => {
  const [publishKitBlob, setPublishKitBlob] = React.useState<?Blob>(null);
  const [publishKitError, setPublishKitError] = React.useState<?string>(null);

  React.useEffect(
    () => {
      let cancelled = false;
      setPublishKitBlob(null);
      setPublishKitError(null);
      createBuildaPublisherKit(
        compressionOutput,
        exportState.gameTitle,
        exportState.cloudVariableNames
      )
        .then(blob => {
          if (!cancelled) setPublishKitBlob(blob);
        })
        .catch(error => {
          console.error('Could not create the Builda publishing kit:', error);
          if (!cancelled) {
            setPublishKitError(
              error && error.message ? error.message : String(error)
            );
          }
        });
      return () => {
        cancelled = true;
      };
    },
    [compressionOutput, exportState.gameTitle, exportState.cloudVariableNames]
  );

  return (
    <Column noMargin alignItems="center">
      <Text size="block-title" align="center">
        <Trans>Your Builda package is ready.</Trans>
      </Text>
      <Text align="center">
        <Trans>
          Download the HTML5 game ZIP or the separate publishing kit. The kit
          includes a Windows `.bat` and an agent guide; only its inner
          `builda-game.zip` is sent to Builda.
        </Trans>
      </Text>
      <Spacer />
      <Line justifyContent="center">
        <BlobDownloadUrlHolder blob={compressionOutput}>
          {blobDownloadUrl => (
            <RaisedButton
              primary
              onClick={() =>
                openBlobDownloadUrl(blobDownloadUrl, 'builda-game.zip')
              }
              label={<Trans>Download Builda game ZIP</Trans>}
            />
          )}
        </BlobDownloadUrlHolder>
        {publishKitBlob ? (
          <BlobDownloadUrlHolder blob={publishKitBlob}>
            {blobDownloadUrl => (
              <RaisedButton
                onClick={() =>
                  openBlobDownloadUrl(blobDownloadUrl, 'builda-publish-kit.zip')
                }
                label={<Trans>Download CLI publishing kit</Trans>}
              />
            )}
          </BlobDownloadUrlHolder>
        ) : (
          <RaisedButton
            disabled
            onClick={() => undefined}
            label={
              publishKitError ? (
                <Trans>Publishing kit could not be prepared</Trans>
              ) : (
                <Trans>Preparing publishing kit...</Trans>
              )
            }
          />
        )}
      </Line>
      {publishKitError && (
        <AlertMessage kind="error">{publishKitError}</AlertMessage>
      )}
      <Text align="center" size="body2" color="secondary">
        <Trans>
          The `.bat` runs the Builda CLI check, sign-in, and draft sync. It does
          not submit a public release.
        </Trans>
      </Text>
      <FlatButton
        label={<Trans>Open Builda upload page</Trans>}
        onClick={() => Window.openExternalURL('https://builda.game/upload')}
      />
      <AlertMessage kind="info">
        <Trans>
          Builda saves only the selected global variables per player, with a 32
          KB limit. Unchecked variables still work in the game but are not
          restored or saved.
        </Trans>
      </AlertMessage>
    </Column>
  );
};

export const browserBuildaHTML5ExportPipeline: ExportPipeline<
  ExportState,
  any,
  ExportOutput,
  ResourcesDownloadOutput,
  CompressionOutput
> = {
  ...browserHTML5ExportPipelineWithAny,
  name: 'browser-builda-html5',
  getInitialExportState: (): ExportState => ({
    gameTitle: '',
    cloudVariableNames: [],
  }),
  canLaunchBuild: (exportState: ExportState) => !!exportState.gameTitle.trim(),
  renderHeader: props => <BuildaExportHeader {...props} />,
  renderExportFlow: (props: ExportFlowProps) => <BuildaExportFlow {...props} />,
  launchExport: async (
    context: ExportPipelineContext<ExportState>,
    preparedExporter: any,
    fallbackAuthor: ?{ id: string, username: string }
  ): Promise<ExportOutput> => {
    const exportOutput = await browserHTML5ExportPipelineWithAny.launchExport(
      context,
      preparedExporter,
      fallbackAuthor
    );
    return {
      ...exportOutput,
      textFiles: adaptBuildaExportFiles(
        exportOutput.textFiles,
        context.exportState.cloudVariableNames
      ),
    };
  },
  renderDoneFooter: ({ compressionOutput, exportState }) => (
    <BuildaDoneFooter
      compressionOutput={compressionOutput}
      exportState={exportState}
    />
  ),
};
