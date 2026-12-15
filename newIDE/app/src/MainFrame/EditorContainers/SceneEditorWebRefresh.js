// @flow

/**
 * When an object is edited without changing a file on disk, reset only its
 * scene renderer so a newly configured sprite is picked up immediately.
 */
export const resetEditedObjectRendererIfNeeded = ({
  isWebApp,
  hasResourceChanged,
  objectName,
  resetInstanceRenderersForObject,
}: {|
  isWebApp: boolean,
  hasResourceChanged?: boolean,
  objectName: string,
  resetInstanceRenderersForObject: (objectName: string) => void,
|}): void => {
  // SceneEditor defaults an omitted hasResourceChanged argument to true.
  // Only an explicit false means we need this additional renderer reset.
  if (isWebApp && hasResourceChanged === false) {
    resetInstanceRenderersForObject(objectName);
  }
};
