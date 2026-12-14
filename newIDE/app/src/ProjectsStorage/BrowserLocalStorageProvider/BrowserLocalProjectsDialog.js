// @flow
import * as React from 'react';
import { Trans } from '@lingui/macro';
import Dialog from '../../UI/Dialog';
import FlatButton from '../../UI/FlatButton';
import RaisedButton from '../../UI/RaisedButton';
import IconButton from '../../UI/IconButton';
import { List } from '../../UI/List';
import ListItem from '@material-ui/core/ListItem';
import ListItemText from '@material-ui/core/ListItemText';
import Text from '../../UI/Text';
import { ColumnStackLayout } from '../../UI/Layout';
import CloudDownload from '../../UI/CustomSvgIcons/CloudDownload';
import Upload from '../../UI/CustomSvgIcons/Upload';
import {
  BlobDownloadUrlHolder,
  openBlobDownloadUrl,
} from '../../Utils/BlobDownloadUrlHolder';
import { showErrorBox } from '../../UI/Messages/MessageBox';
import { sanitizeFilename } from '../../Utils/Filename';
import { type FileMetadata } from '..';

type LocalProject = {|
  fileMetadata: FileMetadata,
  archive: Blob,
|};

type Props = {|
  projects: Array<LocalProject>,
  onChoose: (fileMetadata: FileMetadata) => void,
  onImport: (file: File) => Promise<FileMetadata>,
  onClose: () => void,
|};

const BrowserLocalProjectsDialog = ({
  projects,
  onChoose,
  onImport,
  onClose,
}: Props): React.Node => {
  const fileInputRef = React.useRef<?HTMLInputElement>(null);
  const [isImporting, setIsImporting] = React.useState(false);

  const importFile = async (event: SyntheticInputEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files && event.currentTarget.files[0];
    event.currentTarget.value = '';
    if (!file) return;

    setIsImporting(true);
    try {
      const fileMetadata = await onImport(file);
      onChoose(fileMetadata);
    } catch (rawError) {
      showErrorBox({
        message: 'Unable to import this project archive.',
        rawError,
        errorId: 'browser-local-project-import-error',
      });
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <Dialog
      title={<Trans>Projects saved in this browser</Trans>}
      actions={[
        <FlatButton
          label={<Trans>Close</Trans>}
          key="close"
          primary={false}
          onClick={onClose}
        />,
      ]}
      onRequestClose={onClose}
      open
      maxWidth="sm"
    >
      <ColumnStackLayout noMargin>
        <RaisedButton
          primary
          label={<Trans>Import a GDevelop project ZIP</Trans>}
          icon={<Upload />}
          disabled={isImporting}
          onClick={() => {
            if (fileInputRef.current) fileInputRef.current.click();
          }}
        />
        <input
          ref={fileInputRef}
          type="file"
          accept=".zip,application/zip"
          style={{ display: 'none' }}
          onChange={importFile}
        />
        {projects.length ? (
          <List useGap>
            {projects.map(({ fileMetadata, archive }) => (
              <ListItem key={fileMetadata.fileIdentifier}>
                <ListItemText
                  primary={fileMetadata.name || <Trans>Untitled project</Trans>}
                  secondary={
                    fileMetadata.lastModifiedDate
                      ? new Date(fileMetadata.lastModifiedDate).toLocaleString()
                      : null
                  }
                />
                <RaisedButton
                  label={<Trans>Open</Trans>}
                  onClick={() => onChoose(fileMetadata)}
                />
                <BlobDownloadUrlHolder blob={archive}>
                  {blobDownloadUrl => (
                    <IconButton
                      tooltip={<Trans>Export project ZIP</Trans>}
                      disabled={!blobDownloadUrl}
                      onClick={() =>
                        openBlobDownloadUrl(
                          blobDownloadUrl,
                          `${sanitizeFilename(
                            fileMetadata.name || 'gdevelop-project'
                          )}.zip`
                        )
                      }
                    >
                      <CloudDownload />
                    </IconButton>
                  )}
                </BlobDownloadUrlHolder>
              </ListItem>
            ))}
          </List>
        ) : (
          <Text>
            <Trans>No projects have been saved in this browser yet.</Trans>
          </Text>
        )}
      </ColumnStackLayout>
    </Dialog>
  );
};

export default BrowserLocalProjectsDialog;
