// @flow

/**
 * Pixi cannot infer an image parser from a blob URL because it has no file
 * extension. Keep ordinary URLs and desktop Blob URLs unchanged so the
 * desktop/native path remains intact.
 */
export const getPixiAssetToLoad = (
  url: string,
  isWebApp: boolean
):
  | string
  | {|
      alias: string,
      src: string,
      loadParser: 'loadTextures',
    |} => {
  if (!isWebApp || !url.startsWith('blob:')) {
    return url;
  }

  return {
    alias: url,
    src: url,
    loadParser: 'loadTextures',
  };
};
