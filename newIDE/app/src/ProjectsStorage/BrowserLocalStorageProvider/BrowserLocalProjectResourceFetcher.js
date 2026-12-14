// @flow
import {
  type FetchAllProjectResourcesOptions,
  type FetchAllProjectResourcesResult,
} from '../ResourceFetcher';
import { type FileMetadata } from '..';
import { getStoredBrowserLocalProject } from './BrowserLocalProjectDatabase';
import { readBrowserLocalProjectArchive } from './BrowserLocalProjectArchive';

const resourcesByProjectId: Map<string, Map<string, Blob>> = new Map();

export const fetchBrowserLocalProjectResources = async (
  options: FetchAllProjectResourcesOptions
): Promise<FetchAllProjectResourcesResult> => {
  const { project, fileMetadata, onProgress } = options;
  const { fileIdentifier } = fileMetadata;
  let resources = resourcesByProjectId.get(fileIdentifier);
  if (!resources) {
    const storedProject = await getStoredBrowserLocalProject(fileIdentifier);
    if (!storedProject) {
      return { erroredResources: [] };
    }
    const archiveContent = await readBrowserLocalProjectArchive(
      storedProject.archive
    );
    resources = archiveContent.resources;
    resourcesByProjectId.set(fileIdentifier, resources);
  }

  const projectResources: Map<string, Blob> =
    resources || new Map<string, Blob>();
  const resourcesManager = project.getResourcesManager();
  const resourceNames = resourcesManager.getAllResourceNames().toJSArray();
  const erroredResources: Array<{|
    resourceName: string,
    error: Error,
  |}> = [];
  resourceNames.forEach((resourceName, index) => {
    const resource = resourcesManager.getResource(resourceName);
    const filePath = resource.getFile();
    if (
      filePath.startsWith('http://') ||
      filePath.startsWith('https://') ||
      filePath.startsWith('ftp://') ||
      filePath.startsWith('blob:') ||
      filePath.startsWith('data:')
    ) {
      onProgress(index + 1, resourceNames.length);
      return;
    }

    const blob = projectResources.get(filePath);
    if (!blob) {
      erroredResources.push({
        resourceName,
        error: new Error(`The local project archive is missing ${filePath}.`),
      });
    } else {
      resource.setFile(URL.createObjectURL(blob));
    }
    onProgress(index + 1, resourceNames.length);
  });

  return { erroredResources };
};

export const cacheBrowserLocalProjectResources = (
  fileMetadata: FileMetadata,
  resources: Map<string, Blob>
): void => {
  resourcesByProjectId.set(fileMetadata.fileIdentifier, resources);
};
