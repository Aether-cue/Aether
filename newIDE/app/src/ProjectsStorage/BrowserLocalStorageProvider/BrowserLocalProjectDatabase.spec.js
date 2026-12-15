// @flow

import { deleteStoredBrowserLocalProject } from './BrowserLocalProjectDatabase';

describe('deleteStoredBrowserLocalProject', () => {
  it('deletes only the requested local project key', async () => {
    const deleteRequest = {};
    const objectStore = {
      delete: jest.fn(() => deleteRequest),
    };
    const transaction = {
      objectStore: jest.fn(() => objectStore),
      oncomplete: null,
      onerror: null,
      onabort: null,
      error: null,
    };
    const database = {
      objectStoreNames: { contains: jest.fn(() => true) },
      transaction: jest.fn(() => transaction),
      close: jest.fn(),
      onversionchange: null,
    };
    const openRequest = {
      result: database,
      onsuccess: null,
      onerror: null,
      onblocked: null,
      onupgradeneeded: null,
      error: null,
    };
    global.window = {
      indexedDB: {
        open: jest.fn(() => openRequest),
      },
    };

    const deletion = deleteStoredBrowserLocalProject('local-project-id');
    openRequest.onsuccess();
    await Promise.resolve();
    transaction.oncomplete();
    await deletion;

    expect(database.transaction).toHaveBeenCalledWith('projects', 'readwrite');
    expect(transaction.objectStore).toHaveBeenCalledWith('projects');
    expect(objectStore.delete).toHaveBeenCalledWith('local-project-id');
  });
});
