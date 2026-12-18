// @flow

import { findProjectJsonPathInArchive } from './BrowserLocalProjectArchive';

jest.mock('../../Utils/Serializer', () => ({
  serializeToJSObject: jest.fn(),
}));
jest.mock('../../Utils/BrowserArchiver', () => ({
  archiveFiles: jest.fn(),
  openArchive: jest.fn(),
  listArchiveFiles: jest.fn(),
}));
jest.mock(
  '../DownloadFileStorageProvider/DownloadFileSaveAsDialog',
  () => ({
    downloadResourcesAsBlobs: jest.fn(),
  })
);

describe('findProjectJsonPathInArchive', () => {
  it('prefers game.json at the archive root', () => {
    expect(
      findProjectJsonPathInArchive([
        'nested/game.json',
        'game.json',
        'assets/player.png',
      ])
    ).toBe('game.json');
  });

  it('finds game.json inside a subfolder and ignores __MACOSX metadata', () => {
    expect(
      findProjectJsonPathInArchive([
        '__MACOSX/my-game/._game.json',
        '__MACOSX/my-game/game.json',
        'my-game/assets/player.png',
        'my-game/game.json',
      ])
    ).toBe('my-game/game.json');
  });

  it('returns null when no game.json exists', () => {
    expect(
      findProjectJsonPathInArchive(['assets/player.png', 'README.md'])
    ).toBeNull();
  });
});
