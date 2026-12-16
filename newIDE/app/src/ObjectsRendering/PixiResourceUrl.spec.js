// @flow
import { getPixiAssetToLoad } from './PixiResourceUrl';

describe('getPixiAssetToLoad', () => {
  it('selects the image parser for Blob URLs in the web app', () => {
    const url = 'blob:http://localhost/9f2d';
    expect(getPixiAssetToLoad(url, true)).toEqual({
      alias: url,
      src: url,
      loadParser: 'loadTextures',
    });
  });

  it('leaves ordinary and desktop Blob URLs unchanged', () => {
    const fileUrl = 'file:///project/assets/player.png';
    const blobUrl = 'blob:http://localhost/9f2d';
    expect(getPixiAssetToLoad(fileUrl, true)).toBe(fileUrl);
    expect(getPixiAssetToLoad(blobUrl, false)).toBe(blobUrl);
  });
});
