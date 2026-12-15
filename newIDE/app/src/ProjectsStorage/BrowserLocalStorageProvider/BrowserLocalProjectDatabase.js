// @flow

const DATABASE_NAME = 'gdevelop-browser-local-projects';
const DATABASE_VERSION = 1;
const PROJECTS_OBJECT_STORE = 'projects';

export type StoredBrowserLocalProject = {|
  id: string,
  name: string,
  gameId: string,
  lastModifiedDate: number,
  archive: Blob,
|};

let databasePromise: ?Promise<IDBDatabase> = null;

const openDatabase = (): Promise<IDBDatabase> => {
  if (databasePromise) return databasePromise;
  if (typeof window === 'undefined' || !window.indexedDB) {
    return Promise.reject(
      new Error('Local browser storage is not available in this browser.')
    );
  }

  databasePromise = new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(PROJECTS_OBJECT_STORE)) {
        database.createObjectStore(PROJECTS_OBJECT_STORE, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => {
      const database = request.result;
      database.onversionchange = () => database.close();
      resolve(database);
    };
    request.onerror = () => {
      databasePromise = null;
      reject(
        request.error || new Error('Could not open local project storage.')
      );
    };
    request.onblocked = () => {
      databasePromise = null;
      reject(new Error('Local project storage is blocked by another tab.'));
    };
  });
  return databasePromise;
};

export const listStoredBrowserLocalProjects = async (): Promise<
  Array<StoredBrowserLocalProject>
> => {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(PROJECTS_OBJECT_STORE, 'readonly');
    const objectStore: any = transaction.objectStore(PROJECTS_OBJECT_STORE);
    const request = objectStore.getAll();
    request.onsuccess = () => {
      const projects = ((request.result: any): Array<StoredBrowserLocalProject>);
      projects.sort((a, b) => b.lastModifiedDate - a.lastModifiedDate);
      resolve(projects);
    };
    request.onerror = () =>
      reject(request.error || new Error('Could not list local projects.'));
  });
};

export const getStoredBrowserLocalProject = async (
  id: string
): Promise<?StoredBrowserLocalProject> => {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(PROJECTS_OBJECT_STORE, 'readonly');
    const request: any = transaction.objectStore(PROJECTS_OBJECT_STORE).get(id);
    request.onsuccess = () =>
      resolve(((request.result: any): ?StoredBrowserLocalProject));
    request.onerror = () =>
      reject(request.error || new Error('Could not read the local project.'));
  });
};

export const putStoredBrowserLocalProject = async (
  project: StoredBrowserLocalProject
): Promise<void> => {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(
      PROJECTS_OBJECT_STORE,
      'readwrite'
    );
    transaction.objectStore(PROJECTS_OBJECT_STORE).put(project);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () =>
      reject(
        transaction.error || new Error('Could not save the local project.')
      );
    transaction.onabort = () =>
      reject(
        transaction.error || new Error('Saving the local project was aborted.')
      );
  });
};

export const deleteStoredBrowserLocalProject = async (
  id: string
): Promise<void> => {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(
      PROJECTS_OBJECT_STORE,
      'readwrite'
    );
    transaction.objectStore(PROJECTS_OBJECT_STORE).delete(id);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () =>
      reject(
        transaction.error || new Error('Could not delete the local project.')
      );
    transaction.onabort = () =>
      reject(
        transaction.error ||
          new Error('Deleting the local project was aborted.')
      );
  });
};
