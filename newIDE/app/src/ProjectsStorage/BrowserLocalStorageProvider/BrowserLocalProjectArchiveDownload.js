// @flow
import { type FileMetadata } from '..';
import { openBlobDownloadUrl } from '../../Utils/BlobDownloadUrlHolder';
import { sanitizeFilename } from '../../Utils/Filename';
import { createBrowserLocalProjectArchive } from './BrowserLocalProjectArchive';
import { getStoredBrowserLocalProject } from './BrowserLocalProjectDatabase';

const downloadArchive = (archive: Blob, projectName: string): void => {
  const fileName = `${sanitizeFilename(
    projectName.trim() || 'gdevelop-project'
  )}.zip`;
  const downloadUrl = URL.createObjectURL(archive);
  openBlobDownloadUrl(downloadUrl, fileName);
  window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 60000);
};

export const downloadBrowserLocalProjectArchive = async (
  project: gdProject
): Promise<void> => {
  const archive = await createBrowserLocalProjectArchive(project);
  downloadArchive(archive, project.getName());
};

export const downloadStoredBrowserLocalProjectArchive = async (
  fileMetadata: FileMetadata
): Promise<void> => {
  const storedProject = await getStoredBrowserLocalProject(
    fileMetadata.fileIdentifier
  );
  if (!storedProject) {
    throw new Error('This project is no longer saved in this browser.');
  }
  downloadArchive(
    storedProject.archive,
    fileMetadata.name || storedProject.name
  );
};
