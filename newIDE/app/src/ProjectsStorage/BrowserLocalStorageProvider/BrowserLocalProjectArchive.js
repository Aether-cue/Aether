// @flow
import { serializeToJSObject } from '../../Utils/Serializer';
import {
  archiveFiles,
  openArchive,
  listArchiveFiles,
  type BlobFileDescriptor,
  type TextFileDescriptor,
} from '../../Utils/BrowserArchiver';
import { downloadResourcesAsBlobs } from '../DownloadFileStorageProvider/DownloadFileSaveAsDialog';
import { type StoredBrowserLocalProject } from './BrowserLocalProjectDatabase';

const PROJECT_JSON_FILENAME = 'game.json';
const gd: libGDevelop = global.gd;

const getContentType = (filePath: string): string => {
  const extension = filePath.split('.').pop();
  if (!extension) return 'application/octet-stream';
  const contentTypes: { [string]: string } = {
    png: 'image/png',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    gif: 'image/gif',
    webp: 'image/webp',
    svg: 'image/svg+xml',
    bmp: 'image/bmp',
    mp3: 'audio/mpeg',
    ogg: 'audio/ogg',
    wav: 'audio/wav',
    m4a: 'audio/mp4',
    mp4: 'video/mp4',
    webm: 'video/webm',
    json: 'application/json',
    txt: 'text/plain',
    ttf: 'font/ttf',
    otf: 'font/otf',
    woff: 'font/woff',
    woff2: 'font/woff2',
  };
  return contentTypes[extension.toLowerCase()] || 'application/octet-stream';
};

export const createBrowserLocalProjectArchive = async (
  project: gdProject
): Promise<Blob> => {
  const projectCopy = gd.ProjectHelper.createNewGDJSProject();
  try {
    const serializedProject = new gd.SerializerElement();
    project.serializeTo(serializedProject);
    projectCopy.unserializeFrom(serializedProject);
    serializedProject.delete();

    const blobFiles: Array<BlobFileDescriptor> = [];
    const resourceResult = await downloadResourcesAsBlobs({
      project: projectCopy,
      onAddBlobFile: blobFile => {
        blobFiles.push(blobFile);
      },
      onProgress: () => {},
    });
    if (resourceResult.erroredResources.length) {
      const failedResources = resourceResult.erroredResources
        .map(({ resourceName, error }) => `${resourceName}: ${error.message}`)
        .join('\n');
      throw new Error(
        `Some project resources could not be stored in this browser:\n${failedResources}`
      );
    }

    const textFiles: Array<TextFileDescriptor> = [
      {
        text: JSON.stringify(serializeToJSObject(projectCopy)),
        filePath: PROJECT_JSON_FILENAME,
      },
    ];
    return await archiveFiles({
      textFiles,
      blobFiles,
      basePath: '/',
      onProgress: () => {},
    });
  } finally {
    projectCopy.delete();
  }
};

export const findProjectJsonPathInArchive = (
  filePaths: Array<string>
): ?string => {
  const normalizedPaths = filePaths.filter(
    filePath => !filePath.startsWith('__MACOSX/') && !filePath.endsWith('/')
  );
  const rootMatch = normalizedPaths.find(
    filePath => filePath === PROJECT_JSON_FILENAME
  );
  if (rootMatch) return rootMatch;

  const nestedMatches = normalizedPaths
    .filter(filePath => filePath.endsWith(`/${PROJECT_JSON_FILENAME}`))
    .sort((a, b) => a.length - b.length);
  return nestedMatches[0] || null;
};

export const readBrowserLocalProjectArchive = async (
  archive: Blob
): Promise<{| content: Object, resources: Map<string, Blob> |}> => {
  const filePaths: Array<string> = await listArchiveFiles({
    archiveBlob: archive,
    onProgress: () => {},
  });
  const projectJsonPath = findProjectJsonPathInArchive(filePaths);
  if (!projectJsonPath) {
    throw new Error('The ZIP file does not contain a game.json project file.');
  }
  const basePrefix = projectJsonPath.slice(
    0,
    projectJsonPath.length - PROJECT_JSON_FILENAME.length
  );
  const archiveReader = await openArchive(archive);
  try {
    const projectFile = await archiveReader.getFileBlob(
      projectJsonPath,
      'application/json'
    );
    const content = JSON.parse(await projectFile.text());
    const resources: Map<string, Blob> = new Map();
    for (const filePath of filePaths) {
      if (
        filePath === projectJsonPath ||
        filePath.endsWith('/') ||
        filePath.startsWith('__MACOSX/')
      ) {
        continue;
      }
      if (basePrefix && !filePath.startsWith(basePrefix)) {
        continue;
      }
      const relativePath = basePrefix
        ? filePath.slice(basePrefix.length)
        : filePath;
      if (!relativePath) continue;
      resources.set(
        relativePath,
        await archiveReader.getFileBlob(filePath, getContentType(relativePath))
      );
    }
    return { content, resources };
  } finally {
    await archiveReader.close();
  }
};

export const createStoredBrowserLocalProject = ({
  id,
  name,
  gameId,
  archive,
}: {|
  id: string,
  name: string,
  gameId: string,
  archive: Blob,
|}): StoredBrowserLocalProject => ({
  id,
  name,
  gameId,
  archive,
  lastModifiedDate: Date.now(),
});
