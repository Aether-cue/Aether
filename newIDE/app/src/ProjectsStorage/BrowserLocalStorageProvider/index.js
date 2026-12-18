// @flow
import * as React from 'react';
import { t, Trans } from '@lingui/macro';
import Computer from '../../UI/CustomSvgIcons/Computer';
import Text from '../../UI/Text';
import {
  type StorageProvider,
  type FileMetadata,
  type SaveAsLocation,
} from '..';
import SaveAsOptionsDialog from '../SaveAsOptionsDialog';
import BrowserLocalProjectsDialog from './BrowserLocalProjectsDialog';
import {
  deleteStoredBrowserLocalProject,
  getStoredBrowserLocalProject,
  listStoredBrowserLocalProjects,
  putStoredBrowserLocalProject,
  type StoredBrowserLocalProject,
} from './BrowserLocalProjectDatabase';
import {
  createBrowserLocalProjectArchive,
  createStoredBrowserLocalProject,
  readBrowserLocalProjectArchive,
} from './BrowserLocalProjectArchive';
import { cacheBrowserLocalProjectResources } from './BrowserLocalProjectResourceFetcher';

const makeProjectId = (): string => {
  if (window.crypto && window.crypto.randomUUID) {
    return window.crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random()
    .toString(36)
    .slice(2)}`;
};

const makeFileMetadata = (
  storedProject: StoredBrowserLocalProject
): FileMetadata => ({
  fileIdentifier: storedProject.id,
  name: storedProject.name,
  gameId: storedProject.gameId,
  lastModifiedDate: storedProject.lastModifiedDate,
});

const saveProjectLocally = async (
  project: gdProject,
  id: string,
  name: string
): Promise<FileMetadata> => {
  const archive = await createBrowserLocalProjectArchive(project);
  const storedProject = createStoredBrowserLocalProject({
    id,
    name,
    gameId: project.getProjectUuid(),
    archive,
  });
  await putStoredBrowserLocalProject(storedProject);
  return makeFileMetadata(storedProject);
};

export const importBrowserLocalProjectArchive = async (
  file: File
): Promise<FileMetadata> => {
  const archiveContent = await readBrowserLocalProjectArchive(file);
  if (
    !archiveContent.content ||
    typeof archiveContent.content !== 'object' ||
    Array.isArray(archiveContent.content) ||
    !archiveContent.content.properties ||
    typeof archiveContent.content.properties !== 'object' ||
    Array.isArray(archiveContent.content.properties)
  ) {
    throw new Error('The ZIP file does not contain a GDevelop project.');
  }
  const projectContent: any = archiveContent.content;
  const projectProperties = projectContent.properties;
  const id = makeProjectId();
  const fallbackName = file.name.replace(/\.zip$/i, '') || 'Imported project';
  const name =
    typeof projectProperties.name === 'string' && projectProperties.name.trim()
      ? projectProperties.name.trim()
      : fallbackName;
  const gameId =
    typeof projectProperties.projectUuid === 'string' &&
    projectProperties.projectUuid.trim()
      ? projectProperties.projectUuid
      : id;
  const storedProject = createStoredBrowserLocalProject({
    id,
    name,
    gameId,
    archive: file,
  });
  await putStoredBrowserLocalProject(storedProject);
  cacheBrowserLocalProjectResources(
    makeFileMetadata(storedProject),
    archiveContent.resources
  );
  return makeFileMetadata(storedProject);
};

const BrowserLocalStorageProvider: StorageProvider = {
  internalName: 'BrowserLocalStorage',
  name: t`Save in this browser`,
  renderIcon: props => <Computer fontSize={props.size} />,
  getProjectLocation: ({ projectName, saveAsLocation }) => ({
    fileIdentifier:
      saveAsLocation && saveAsLocation.fileIdentifier
        ? saveAsLocation.fileIdentifier
        : makeProjectId(),
    name: projectName,
  }),
  renderNewProjectSaveAsLocationChooser: () => (
    <Text>
      <Trans>This project will be stored locally in this browser.</Trans>
    </Text>
  ),
  createOperations: ({ setDialog, closeDialog }) => ({
    onOpenWithPicker: async (): Promise<?FileMetadata> => {
      const storedProjects = await listStoredBrowserLocalProjects();
      const projects = storedProjects.map(storedProject => ({
        fileMetadata: makeFileMetadata(storedProject),
        archive: storedProject.archive,
      }));
      return new Promise(resolve => {
        setDialog(() => (
          <BrowserLocalProjectsDialog
            projects={projects}
            onChoose={fileMetadata => {
              closeDialog();
              resolve(fileMetadata);
            }}
            onImport={importBrowserLocalProjectArchive}
            onDelete={fileMetadata =>
              deleteStoredBrowserLocalProject(fileMetadata.fileIdentifier)
            }
            onClose={() => {
              closeDialog();
              resolve(null);
            }}
          />
        ));
      });
    },
    onOpen: async (fileMetadata: FileMetadata) => {
      const storedProject = await getStoredBrowserLocalProject(
        fileMetadata.fileIdentifier
      );
      if (!storedProject) {
        throw new Error('This project is no longer saved in this browser.');
      }
      const archiveContent = await readBrowserLocalProjectArchive(
        storedProject.archive
      );
      const updatedFileMetadata = makeFileMetadata(storedProject);
      cacheBrowserLocalProjectResources(
        updatedFileMetadata,
        archiveContent.resources
      );
      return { content: archiveContent.content };
    },
    onChooseSaveProjectAsLocation: async ({
      project,
      fileMetadata,
      displayOptionToGenerateNewProjectUuid,
    }) =>
      new Promise(resolve => {
        setDialog(() => (
          <SaveAsOptionsDialog
            onCancel={() => {
              closeDialog();
              resolve({ saveAsLocation: null, saveAsOptions: null });
            }}
            nameSuggestion={
              fileMetadata ? `${project.getName()} - Copy` : project.getName()
            }
            displayOptionToGenerateNewProjectUuid={
              displayOptionToGenerateNewProjectUuid
            }
            onSave={({ name, generateNewProjectUuid }) => {
              closeDialog();
              resolve({
                saveAsLocation: {
                  fileIdentifier: makeProjectId(),
                  name,
                },
                saveAsOptions: { generateNewProjectUuid },
              });
            }}
          />
        ));
      }),
    onSaveProject: async (project: gdProject, fileMetadata: FileMetadata) => {
      const newFileMetadata = await saveProjectLocally(
        project,
        fileMetadata.fileIdentifier,
        project.getName()
      );
      return { wasSaved: true, fileMetadata: newFileMetadata };
    },
    onSaveProjectAs: async (
      project: gdProject,
      saveAsLocation: ?SaveAsLocation,
      options
    ) => {
      const fileIdentifier = saveAsLocation && saveAsLocation.fileIdentifier;
      if (!saveAsLocation || !fileIdentifier) {
        throw new Error('A local browser storage location was not chosen.');
      }
      const name = saveAsLocation.name || project.getName();
      options.onStartSaving();
      const newFileMetadata: FileMetadata = {
        fileIdentifier,
        name,
        gameId: project.getProjectUuid(),
        lastModifiedDate: Date.now(),
      };
      await options.onMoveResources({ newFileMetadata });
      const savedFileMetadata = await saveProjectLocally(
        project,
        fileIdentifier,
        name
      );
      return { wasSaved: true, fileMetadata: savedFileMetadata };
    },
  }),
};

export default BrowserLocalStorageProvider;
