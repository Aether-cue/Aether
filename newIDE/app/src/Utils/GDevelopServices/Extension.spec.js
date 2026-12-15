// @flow
import Window from '../Window';
import {
  cdnClient,
  client,
  getExtensionsRegistry,
  getBehaviorsRegistry,
  getObjectsRegistry,
} from './Extension';

const registry = {
  version: 'v2',
  extensionShortHeaders: [],
  views: { default: { firstExtensionIds: [] } },
};
const registryCdnUrl =
  'https://resources.gdevelop-app.com/extensions-database/extensions-database-v2.json';

describe('Extension service', () => {
  afterEach(() => jest.restoreAllMocks());

  it('loads the registry from the CORS-enabled CDN in the web app', async () => {
    jest.spyOn(Window, 'isInWebApp').mockReturnValue(true);
    const assetApiGet = jest.spyOn(client, 'get');
    const cdnGet = jest
      .spyOn(cdnClient, 'get')
      .mockResolvedValue({ data: registry });

    const result = await getExtensionsRegistry();

    expect(assetApiGet).not.toHaveBeenCalled();
    expect(cdnGet).toHaveBeenCalledWith(registryCdnUrl);
    expect(result.headers).toEqual([]);
    expect(result.views.default.firstIds).toEqual([]);
  });

  it('keeps using the Asset API to resolve the registry in the desktop app', async () => {
    jest.spyOn(Window, 'isInWebApp').mockReturnValue(false);
    const assetApiGet = jest.spyOn(client, 'get').mockResolvedValue({
      data: { databaseUrl: 'https://cdn.example/registry.json' },
    });
    const cdnGet = jest
      .spyOn(cdnClient, 'get')
      .mockResolvedValue({ data: registry });

    await getExtensionsRegistry();

    expect(assetApiGet).toHaveBeenCalledWith('/extension', {
      params: { environment: 'live' },
    });
    expect(cdnGet).toHaveBeenCalledWith('https://cdn.example/registry.json');
  });

  for (const [kind, getRegistry] of [
    ['behavior', getBehaviorsRegistry],
    ['object', getObjectsRegistry],
  ]) {
    it(`loads the ${kind} registry from the CDN in the web app`, async () => {
      jest.spyOn(Window, 'isInWebApp').mockReturnValue(true);
      const assetApiGet = jest.spyOn(client, 'get');
      const cdnGet = jest.spyOn(cdnClient, 'get').mockResolvedValue({
        data: { headers: [], views: { default: {} } },
      });

      const result = await getRegistry();

      expect(assetApiGet).not.toHaveBeenCalled();
      expect(cdnGet).toHaveBeenCalledWith(
        `https://resources.gdevelop-app.com/${kind}s-database/${kind}s-database-v2.json`
      );
      expect(result.headers).toEqual([]);
    });

    it(`keeps using the Asset API for the ${kind} registry on desktop`, async () => {
      jest.spyOn(Window, 'isInWebApp').mockReturnValue(false);
      const assetApiGet = jest.spyOn(client, 'get').mockResolvedValue({
        data: { databaseUrl: 'https://cdn.example/registry.json' },
      });
      const cdnGet = jest.spyOn(cdnClient, 'get').mockResolvedValue({
        data: { headers: [], views: { default: {} } },
      });

      await getRegistry();

      expect(assetApiGet).toHaveBeenCalledWith(`/${kind}`, {
        params: { environment: 'live' },
      });
      expect(cdnGet).toHaveBeenCalledWith('https://cdn.example/registry.json');
    });
  }
});
