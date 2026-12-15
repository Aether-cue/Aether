// @flow
import {
  type ResourceExternalEditor,
  type ExternalEditorInput,
  type ExternalEditorOutput,
  type ExternalEditorBase64Resource,
  type EditWithExternalEditorOptions,
  saveBlobUrlsFromExternalEditorBase64Resources,
  freeBlobsAndUpdateMetadata,
  patchExternalEditorMetadataWithResourcesNamesIfNecessary,
  readMetadata,
} from './ResourceExternalEditor';
import { sendExternalEditorOpened } from '../Utils/Analytics/EventSender';
import { t } from '@lingui/macro';
import { isBlobURL, isURL, updateResourceJsonMetadata } from './ResourceUtils';
import { type ResourceKind } from './ResourceSource';
import {
  convertBlobToDataURL,
  downloadUrlsToBlobs,
  type ItemResult,
} from '../Utils/BlobDownloader';
import { showWarningBox } from '../UI/Messages/MessageBox';
import { displayBlackLoadingScreenOrThrow } from '../Utils/BrowserExternalWindowUtils';
import { UserCancellationError } from '../LoginProvider/Utils';
import { triggerOnResourceExternallyChanged } from '../MainFrame/ResourcesWatcher';
let nextExternalEditorWindowId = 0;

const externalEditorIndexHtml: { ['piskel' | 'yarn' | 'jfxr']: string } = {
  piskel: 'external/piskel/piskel-index.html',
  yarn: 'external/yarn/yarn-index.html',
  jfxr: 'external/jfxr/jfxr-index.html',
};

type BrowserExternalEditorHost = {|
  targetWindow: any,
  addLoadListener: (listener: any) => void,
  addUnloadListener: (listener: any) => void,
  postMessage: (message: any, targetOrigin: string) => void,
  navigate: (url: string) => void,
  close: () => void,
  hideLoading?: () => void,
  onLoadTimeout?: () => void,
|};

const openAndWaitForExternalEditorWindow = async ({
  externalEditorHost,
  externalEditorName,
  externalEditorInput,
  signal,
}: {|
  externalEditorHost: BrowserExternalEditorHost,
  externalEditorName: 'piskel' | 'yarn' | 'jfxr',
  externalEditorInput: ExternalEditorInput,
  signal: AbortSignal,
|}): Promise<?ExternalEditorOutput> => {
  if (signal.aborted) {
    externalEditorHost.close();
    return Promise.reject(new UserCancellationError(''));
  }
  return new Promise((resolve, reject) => {
    let externalEditorReady = false;
    let externalEditorClosed = false;
    let externalEditorOutput: ?ExternalEditorOutput = null;

    const onMessageEvent = (event: MessageEvent) => {
      if (event.source !== externalEditorHost.targetWindow) {
        return;
      }

      if (!event.data || typeof event.data !== 'object') {
        console.warn(
          'Ignoring malformed message data from the external editor window.'
        );
        return;
      }

      const { id, payload } = event.data;
      if (id === `external-editor-ready`) {
        console.info(`External editor "${externalEditorName}" ready.`);

        // Some browsers like Safari might not trigger the "load" event, but now we can
        // be sure the editor is loaded: the proof being that we received this message.
        // Mark the editor as ready and re-attach an unload listener to be safe.
        externalEditorReady = true;
        if (externalEditorHost.hideLoading) externalEditorHost.hideLoading();
        externalEditorHost.addUnloadListener(() => {
          onExternalEditorWindowClosed();
        });

        // Now that the external editor is loaded and ready, we can ask it to open the resources.
        externalEditorHost.postMessage(
          {
            id: 'open-external-editor-input',
            payload: externalEditorInput,
          },
          // Ensure only external editors hosted on the same server as the GDevelop editor
          // can receive the message:
          window.location.origin
        );
      } else if (id === `save-external-editor-output`) {
        console.info(
          `Received data from external editor "${externalEditorName}."`
        );
        // $FlowFixMe[incompatible-type] - assuming the typing is good.
        externalEditorOutput = payload;
      } else if (event.data.id === 'close') {
        externalEditorHost.close();
        onExternalEditorWindowClosed();
      }
    };
    window.addEventListener('message', onMessageEvent);

    const onExternalEditorWindowClosed = () => {
      if (externalEditorClosed) {
        // Somehow this editor was already closed.
        return;
      }
      externalEditorClosed = true;
      console.info(`External editor "${externalEditorName}" closed.`);
      window.removeEventListener('message', onMessageEvent);
      resolve(externalEditorOutput);
    };

    signal.addEventListener('abort', () => {
      reject(new UserCancellationError(''));
      if (externalEditorClosed) return;
      externalEditorHost.close();
      onExternalEditorWindowClosed();
    });

    externalEditorHost.addLoadListener(() => {
      console.info(`External editor "${externalEditorName}" loaded.`);

      externalEditorHost.addUnloadListener(() => {
        onExternalEditorWindowClosed();
      });
    });

    // Change the HTML file displayed by the window so that it starts loading
    // the editor.
    // The browser will load the editor HTML/CSS/JS, then will fire the `load` event
    // (though not on Safari), then the editor will send a `external-editor-ready` event
    // (on all browsers), after which we will then be ready to have it open the resources.
    // (see `open-external-editor-input`).
    externalEditorHost.navigate(externalEditorIndexHtml[externalEditorName]);

    // If the editor is not ready after 10 seconds and not closed, force it to be closed.
    // Something wrong is going on and we don't want to block the user.
    setTimeout(() => {
      if (externalEditorReady || externalEditorClosed) return;
      console.info(
        `External editor "${externalEditorName} not loaded after 10 seconds - closing its window."`
      );

      // The external editor is not loaded after 10 seconds, abort.
      externalEditorHost.close();
      onExternalEditorWindowClosed();
      if (externalEditorHost.onLoadTimeout) externalEditorHost.onLoadTimeout();
    }, 10000);
  });
};

/**
 * Download (or read locally) resources and prepare them to be edited
 * by an external editor.
 */
export const downloadAndPrepareExternalEditorBase64Resources = async ({
  project,
  resourceNames,
}: {|
  project: gdProject,
  resourceNames: Array<string>,
|}): Promise<Array<ExternalEditorBase64Resource>> => {
  type ResourceToDownload = {|
    resourceName: string,
    url: string,
  |};

  const urlsToDownload: Array<ResourceToDownload> = [];
  const resourcesManager = project.getResourcesManager();
  resourceNames.forEach(resourceName => {
    if (!resourcesManager.hasResource(resourceName)) return;

    const resource = resourcesManager.getResource(resourceName);
    const url = resource.getFile();
    if (isURL(url)) {
      urlsToDownload.push({
        url,
        resourceName,
      });
    } else {
      console.error('Unsupported local file for a resource - ignoring it.');
    }
  });

  const downloadedBlobs: Array<
    ItemResult<ResourceToDownload>
    // $FlowFixMe[incompatible-type]
  > = await downloadUrlsToBlobs({
    urlContainers: urlsToDownload,
    onProgress: (count, total) => {},
  });

  const resourcesToDataUrl = new Map<
    string,
    {|
      dataUrl: string,
      localFilePath?: string,
    |}
  >();
  await Promise.all(
    downloadedBlobs.map(async ({ error, blob, item }) => {
      if (blob) {
        try {
          resourcesToDataUrl.set(item.resourceName, {
            dataUrl: await convertBlobToDataURL(blob),
          });
        } catch (error) {
          console.error(
            `Unable to read data from resource "${
              item.resourceName
            }" - ignoring it.`,
            error
          );
        }
      }
    })
  );

  return resourceNames.map(resourceName => {
    const resourceData = resourcesToDataUrl.get(resourceName);
    if (!resourceData)
      return {
        name: resourceName,
        dataUrl: '',
      };

    const { localFilePath, dataUrl } = resourceData;
    return {
      name: resourceName,
      dataUrl,
      localFilePath,
    };
  });
};

/**
 * Edit one or more resources with the specified external editor.
 */
const editWithBrowserExternalEditor = async ({
  externalEditorName,
  externalEditorHost,
  defaultName,
  metadataKey,
  resourceKind,
  options,
}: {|
  externalEditorName: 'piskel' | 'yarn' | 'jfxr',
  externalEditorHost: BrowserExternalEditorHost,
  defaultName: string,
  metadataKey: string,
  resourceKind: ResourceKind,
  options: EditWithExternalEditorOptions,
|}) => {
  const { project, resourceNames, resourceManagementProps, signal } = options;

  // Fetch all edited resources as base64 encoded "data urls" (`data:...`).
  const resources = await downloadAndPrepareExternalEditorBase64Resources({
    project,
    resourceNames,
  }).catch(error => {
    externalEditorHost.close();
    throw error;
  });

  const externalEditorInput: ExternalEditorInput = {
    singleFrame: options.extraOptions.singleFrame,
    externalEditorData: readMetadata(
      metadataKey,
      options.extraOptions.existingMetadata
    ),
    fps: options.extraOptions.fps,
    isLooping: options.extraOptions.isLooping,
    name: options.extraOptions.name || resourceNames[0] || defaultName,
    resources,
  };

  sendExternalEditorOpened(externalEditorName);
  const externalEditorOutput: ?ExternalEditorOutput = await openAndWaitForExternalEditorWindow(
    { externalEditorHost, externalEditorName, externalEditorInput, signal }
  );
  if (!externalEditorOutput) return null; // Changes cancelled.

  const resourcesManager = project.getResourcesManager();
  const previousResourceFilesByName: Map<string, string> = new Map();
  externalEditorOutput.resources.forEach(({ name }) => {
    if (name && resourcesManager.hasResource(name)) {
      previousResourceFilesByName.set(
        name,
        resourcesManager.getResource(name).getFile()
      );
    }
  });

  // Save the edited files back to the GDevelop resources, as "blob urls" (blob:...)
  // which can then uploaded or saved locally.
  const modifiedResources = await saveBlobUrlsFromExternalEditorBase64Resources(
    {
      baseNameForNewResources: externalEditorOutput.baseNameForNewResources,
      project,
      resources: externalEditorOutput.resources,
      resourceKind,
    }
  );

  // Ask the project to persist the resources ("blob urls" will be either uploaded
  // or saved locally).
  try {
    await resourceManagementProps.onFetchNewlyAddedResources();
  } catch (error) {
    console.error(
      'An error happened while fetching the newly added resources:',
      error
    );
  }

  const modifiedResourceNames = modifiedResources.map(({ resource }) =>
    resource.getName()
  );

  // Some editors (Piskel) need to have resource names persisted.
  patchExternalEditorMetadataWithResourcesNamesIfNecessary(
    modifiedResourceNames,
    externalEditorOutput.externalEditorData
  );

  const editorMetadata = options.extraOptions.singleFrame
    ? externalEditorOutput.externalEditorData
    : null;
  const isBrowserLocalStorage =
    options.getStorageProvider().internalName === 'BrowserLocalStorage';

  if (isBrowserLocalStorage) {
    // BrowserLocalStorage includes these Blob URLs in its next ZIP save.
    if (editorMetadata) {
      modifiedResources.forEach(({ resource }) => {
        updateResourceJsonMetadata(resource, { [metadataKey]: editorMetadata });
      });
    }

    // Revoke replaced URLs only after the project points to the new resources.
    const currentResourceFileUrls: Set<string> = new Set(
      resourcesManager
        .getAllResourceNames()
        .toJSArray()
        .map(resourceName =>
          resourcesManager.getResource(resourceName).getFile()
        )
    );
    previousResourceFilesByName.forEach(previousFile => {
      if (
        isBlobURL(previousFile) &&
        !currentResourceFileUrls.has(previousFile)
      ) {
        URL.revokeObjectURL(previousFile);
      }
    });
  } else {
    // Other providers upload the resources; those Blob URLs are temporary.
    freeBlobsAndUpdateMetadata({
      modifiedResources,
      metadataKey,
      metadata: editorMetadata,
    });
  }

  const hasCreatedAnyResource = externalEditorOutput.resources.some(
    resource => !resource.name
  );
  if (hasCreatedAnyResource) {
    resourceManagementProps.onNewResourcesAdded();
  }

  // Manually trigger a "resource externally changed" for the resources that were modified.
  console.log(
    `External editor triggering resource changed events for resources "${modifiedResourceNames.join(
      ', '
    )}".`
  );
  modifiedResourceNames.forEach(resourceName => {
    if (!project.getResourcesManager().hasResource(resourceName)) return;
    const resource = project.getResourcesManager().getResource(resourceName);
    const file = resource.getFile();
    if (!file) return;

    triggerOnResourceExternallyChanged({
      identifier: file,
    });
  });

  return {
    resources: modifiedResources.map(({ resource, originalIndex }) => ({
      name: resource.getName(),
      originalIndex,
    })),
    newName: externalEditorOutput.baseNameForNewResources,
    newMetadata: { [metadataKey]: externalEditorOutput.externalEditorData },
  };
};

const cloudProjectWarning = t`You need to save this project as a cloud project to install this asset. Please save your project and try again.`;
const piskelStorageWarning = t`Piskel works with projects saved in this browser or in the cloud. Save this project to one of those locations, then try again.`;

/**
 * Open a window showing a black "loading..." screen. It's important this is done
 * NOT in an asynchronous way but JUST after a click. Otherwise, browsers like Safari
 * will block the window opening.
 */
const immediatelyOpenLoadingWindowForExternalEditor = () => {
  const targetId = 'GDevelopExternalEditor' + nextExternalEditorWindowId++;
  const width = 800;
  const height = 600;
  const left = window.screenX + window.innerWidth / 2 - width / 2;
  const top = window.screenY + window.innerHeight / 2 - height / 2;

  const externalEditorWindow = window.open(
    'about:blank',
    targetId,
    `width=${width},height=${height},left=${left},top=${top}`
  );
  if (!externalEditorWindow) {
    throw new Error(
      "Can't open the external editor because of browser restrictions."
    );
  }

  displayBlackLoadingScreenOrThrow(externalEditorWindow);

  return externalEditorWindow;
};

const createPopupExternalEditorHost = (
  externalEditorWindow: any
): BrowserExternalEditorHost => ({
  targetWindow: externalEditorWindow,
  addLoadListener: listener =>
    externalEditorWindow.addEventListener('load', listener),
  addUnloadListener: listener =>
    externalEditorWindow.addEventListener('unload', listener),
  postMessage: (message, targetOrigin) =>
    externalEditorWindow.postMessage(message, targetOrigin),
  navigate: url => {
    externalEditorWindow.location = new URL(
      url,
      window.location.href
    ).toString();
  },
  close: () => externalEditorWindow.close(),
});

const immediatelyOpenInlineEditorFrameForPiskel = (
  loadingMessage: string,
  loadErrorMessage: string
): BrowserExternalEditorHost => {
  const overlay = document.createElement('div');
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'Piskel pixel-art editor');
  overlay.style.cssText =
    'position:fixed;inset:0;z-index:2147483647;background:#171717;';

  const iframe = document.createElement('iframe');
  iframe.title = 'Piskel pixel-art editor';
  iframe.style.cssText =
    'position:absolute;inset:0;width:100%;height:100%;border:0;display:block;background:#171717;';

  const loadingScreen = document.createElement('div');
  loadingScreen.setAttribute('role', 'status');
  loadingScreen.style.cssText =
    'position:absolute;inset:0;z-index:1;display:flex;align-items:center;justify-content:center;background:#171717;color:#fff;font:16px sans-serif;';
  loadingScreen.textContent = loadingMessage;

  overlay.appendChild(iframe);
  overlay.appendChild(loadingScreen);
  const body = document.body;
  if (!body) throw new Error('Cannot embed Piskel without a document body.');
  const previousBodyOverflow = body.style.overflow;
  body.style.overflow = 'hidden';
  body.appendChild(overlay);

  let isClosed = false;
  return {
    targetWindow: iframe.contentWindow,
    addLoadListener: listener => iframe.addEventListener('load', listener),
    addUnloadListener: listener => {
      const frameWindow = iframe.contentWindow;
      if (frameWindow) frameWindow.addEventListener('unload', listener);
    },
    postMessage: (message, targetOrigin) => {
      const frameWindow = iframe.contentWindow;
      if (frameWindow) frameWindow.postMessage(message, targetOrigin);
    },
    navigate: url => {
      iframe.src = new URL(url, window.location.href).toString();
    },
    close: () => {
      if (isClosed) return;
      isClosed = true;
      overlay.remove();
      body.style.overflow = previousBodyOverflow;
    },
    hideLoading: () => loadingScreen.remove(),
    onLoadTimeout: () =>
      showWarningBox(loadErrorMessage, { delayToNextTick: true }),
  };
};

/**
 * This is the list of editors that can be used to edit resources
 * when running in a browser.
 */
const editors: Array<ResourceExternalEditor> = [
  {
    name: 'piskel-app',
    createDisplayName: t`Create with Piskel`,
    editDisplayName: t`Edit with Piskel`,
    kind: 'image',
    edit: async options => {
      const storageProviderName = options.getStorageProvider().internalName;
      if (
        storageProviderName !== 'Cloud' &&
        storageProviderName !== 'BrowserLocalStorage'
      ) {
        const { i18n } = options;
        showWarningBox(i18n._(piskelStorageWarning), {
          delayToNextTick: true,
        });
        return null;
      }

      const { i18n } = options;
      const externalEditorHost = immediatelyOpenInlineEditorFrameForPiskel(
        i18n._(t`Opening Piskel...`),
        i18n._(t`Piskel could not be opened. Please try again.`)
      );
      // $FlowFixMe[incompatible-type]
      return await editWithBrowserExternalEditor({
        options,
        externalEditorHost,
        externalEditorName: 'piskel',
        defaultName: 'New image',
        metadataKey: 'pskl',
        resourceKind: 'image',
      });
    },
  },
  {
    name: 'jfxr-app',
    createDisplayName: t`Create with Jfxr`,
    editDisplayName: t`Edit with Jfxr`,
    kind: 'audio',
    edit: async options => {
      if (options.getStorageProvider().internalName !== 'Cloud') {
        const { i18n } = options;
        showWarningBox(i18n._(cloudProjectWarning), {
          delayToNextTick: true,
        });
        return null;
      }

      const externalEditorHost = createPopupExternalEditorHost(
        immediatelyOpenLoadingWindowForExternalEditor()
      );
      return await editWithBrowserExternalEditor({
        options,
        externalEditorHost,
        externalEditorName: 'jfxr',
        defaultName: 'New sound effect',
        metadataKey: 'jfxr',
        resourceKind: 'audio',
      });
    },
  },
  {
    name: 'yarn-app',
    createDisplayName: t`Create with Yarn`,
    editDisplayName: t`Edit with Yarn`,
    kind: 'json',
    edit: async options => {
      if (options.getStorageProvider().internalName !== 'Cloud') {
        const { i18n } = options;
        showWarningBox(i18n._(cloudProjectWarning), {
          delayToNextTick: true,
        });
        return null;
      }

      const externalEditorHost = createPopupExternalEditorHost(
        immediatelyOpenLoadingWindowForExternalEditor()
      );
      return await editWithBrowserExternalEditor({
        options,
        externalEditorHost,
        externalEditorName: 'yarn',
        defaultName: 'New dialogue tree',
        metadataKey: 'yarn',
        resourceKind: 'json',
      });
    },
  },
];

export default editors;
