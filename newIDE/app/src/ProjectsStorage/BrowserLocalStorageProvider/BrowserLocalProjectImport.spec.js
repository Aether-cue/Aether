// @flow

import { importBrowserLocalProjectArchive } from './index';
import {
  createStoredBrowserLocalProject,
  readBrowserLocalProjectArchive,
} from './BrowserLocalProjectArchive';
import { putStoredBrowserLocalProject } from './BrowserLocalProjectDatabase';
import { cacheBrowserLocalProjectResources } from './BrowserLocalProjectResourceFetcher';

jest.mock('./BrowserLocalProjectArchive', () => ({
  __esModule: true,
  readBrowserLocalProjectArchive: jest.fn(),
  createStoredBrowserLocalProject: jest.fn(),
}));
jest.mock('./BrowserLocalProjectDatabase', () => ({
  __esModule: true,
  getStoredBrowserLocalProject: jest.fn(),
  listStoredBrowserLocalProjects: jest.fn(),
  putStoredBrowserLocalProject: jest.fn(),
}));
jest.mock('./BrowserLocalProjectResourceFetcher', () => ({
  __esModule: true,
  cacheBrowserLocalProjectResources: jest.fn(),
}));
jest.mock('./BrowserLocalProjectsDialog', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('../SaveAsOptionsDialog', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('../../UI/CustomSvgIcons/Computer', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('../../UI/Text', () => ({
  __esModule: true,
  default: () => null,
}));

const mockFn = (fn: Function): JestMockFn<any, any> => fn;

const makeArchiveResult = (content: any) => ({
  content,
  resources: new Map([['resources/image.png', 'image blob']]),
});

describe('importBrowserLocalProjectArchive', () => {
  beforeEach(() => {
    global.window = {
      crypto: { randomUUID: jest.fn(() => 'generated-project-id') },
    };

    mockFn(readBrowserLocalProjectArchive).mockReset();
    mockFn(createStoredBrowserLocalProject).mockReset();
    mockFn(putStoredBrowserLocalProject).mockReset();
    mockFn(cacheBrowserLocalProjectResources).mockReset();

    mockFn(createStoredBrowserLocalProject).mockImplementation(options => ({
      ...options,
      lastModifiedDate: 123,
    }));
    mockFn(putStoredBrowserLocalProject).mockResolvedValue(undefined);
  });

  it('reads the project name and UUID from content.properties', async () => {
    const file = { name: 'uploaded-project.zip' };
    mockFn(readBrowserLocalProjectArchive).mockResolvedValue(
      makeArchiveResult({
        properties: {
          name: 'Real project name',
          projectUuid: 'real-project-uuid',
        },
      })
    );

    const metadata = await importBrowserLocalProjectArchive(file);

    expect(createStoredBrowserLocalProject).toHaveBeenCalledWith({
      id: 'generated-project-id',
      name: 'Real project name',
      gameId: 'real-project-uuid',
      archive: file,
    });
    expect(putStoredBrowserLocalProject).toHaveBeenCalledWith({
      id: 'generated-project-id',
      name: 'Real project name',
      gameId: 'real-project-uuid',
      archive: file,
      lastModifiedDate: 123,
    });
    expect(cacheBrowserLocalProjectResources).toHaveBeenCalledWith(
      {
        fileIdentifier: 'generated-project-id',
        name: 'Real project name',
        gameId: 'real-project-uuid',
        lastModifiedDate: 123,
      },
      expect.any(Map)
    );
    expect(metadata).toEqual({
      fileIdentifier: 'generated-project-id',
      name: 'Real project name',
      gameId: 'real-project-uuid',
      lastModifiedDate: 123,
    });
  });

  it('falls back to the ZIP filename and generated UUID when properties are missing', async () => {
    const file = { name: 'fallback-project.zip' };
    mockFn(readBrowserLocalProjectArchive).mockResolvedValue(
      makeArchiveResult({ properties: {} })
    );

    await importBrowserLocalProjectArchive(file);

    expect(createStoredBrowserLocalProject).toHaveBeenCalledWith({
      id: 'generated-project-id',
      name: 'fallback-project',
      gameId: 'generated-project-id',
      archive: file,
    });
    expect(putStoredBrowserLocalProject).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['null content', null],
    ['array content', []],
    ['empty object content', {}],
    ['missing properties', { other: 'value' }],
    ['null properties', { properties: null }],
    ['array properties', { properties: [] }],
    ['string properties', { properties: 'not an object' }],
  ])('rejects %s without saving', async (_description, content) => {
    const file = { name: 'invalid-project.zip' };
    mockFn(readBrowserLocalProjectArchive).mockResolvedValue(
      makeArchiveResult(content)
    );

    await expect(importBrowserLocalProjectArchive(file)).rejects.toThrow(
      'The ZIP file does not contain a GDevelop project.'
    );

    expect(createStoredBrowserLocalProject).not.toHaveBeenCalled();
    expect(putStoredBrowserLocalProject).not.toHaveBeenCalled();
    expect(cacheBrowserLocalProjectResources).not.toHaveBeenCalled();
  });
});
