// @flow

/**
 * When an object is edited without changing a file on disk, reset only its
 * scene renderer so a newly configured sprite is picked up immediately.
 */
export const resetEditedObjectRendererIfNeeded = ({
  isWebApp,
  hasResourceChanged,
  objectName,
  resourceNames,
  evictInvalidPIXITexture,
  resetInstanceRenderersForObject,
}: {|
  isWebApp: boolean,
  hasResourceChanged?: boolean,
  objectName: string,
  resourceNames?: Array<string>,
  evictInvalidPIXITexture?: (resourceName: string) => void,
  resetInstanceRenderersForObject: (objectName: string) => void,
|}): void => {
  // SceneEditor defaults an omitted hasResourceChanged argument to true.
  // Only an explicit false means we need this additional renderer reset.
  if (isWebApp && hasResourceChanged === false) {
    // Evict only the invalid sentinel before remounting. Valid/loading
    // textures keep their update listeners and the desktop path is untouched.
    if (evictInvalidPIXITexture && resourceNames) {
      resourceNames.forEach(evictInvalidPIXITexture);
    }
    resetInstanceRenderersForObject(objectName);
  }
};

/**
 * Wait for the renderer refresh before resetting the edited object. If the
 * refresh fails, keep the editor usable by logging the error and applying the
 * object-only reset as a fallback.
 */
export const resetEditedObjectRendererAfterRefresh = ({
  rendererRefresh,
  resetEditedRenderer,
}: {|
  rendererRefresh: Promise<any>,
  resetEditedRenderer: () => void,
|}): Promise<any> =>
  Promise.resolve(rendererRefresh).then(resetEditedRenderer, error => {
    console.error(
      'Failed to refresh renderers after editing an object; applying the object renderer reset as a fallback.',
      error
    );
    resetEditedRenderer();
  });
