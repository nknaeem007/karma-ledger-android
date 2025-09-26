
const DB_NAME = 'KarmaLedgerDB';
const DB_VERSION = 1;
const STORE_NAME = 'keyval';

let db: IDBDatabase | null = null;

function getDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined') {
      // Running on the server, do nothing.
      return reject(new Error('IndexedDB not available on server-side'));
    }
    if (db) {
      resolve(db);
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => {
      reject(request.error);
    };

    request.onsuccess = () => {
      db = request.result;
      resolve(db);
    };

    request.onupgradeneeded = () => {
      const newDb = request.result;
      if (!newDb.objectStoreNames.contains(STORE_NAME)) {
        newDb.createObjectStore(STORE_NAME);
      }
    };
  });
}

export async function getFromDb<T>(key: IDBValidKey): Promise<T | undefined> {
    if (typeof window === 'undefined') return undefined;
    const db = await getDb();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(STORE_NAME, 'readonly');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.get(key);

        request.onerror = () => {
        reject(request.error);
        };

        request.onsuccess = () => {
        resolve(request.result as T | undefined);
        };
    });
}

export async function setToDb(key: IDBValidKey, value: any): Promise<void> {
    if (typeof window === 'undefined') return;
    const db = await getDb();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(STORE_NAME, 'readwrite');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.put(value, key);

        request.onerror = () => {
        reject(request.error);
        };

        request.onsuccess = () => {
        resolve();
        };
    });
}

export async function deleteFromDb(key: IDBValidKey): Promise<void> {
    if (typeof window === 'undefined') return;
    const db = await getDb();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(STORE_NAME, 'readwrite');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.delete(key);

        request.onerror = () => {
            reject(request.error);
        };

        request.onsuccess = () => {
            resolve();
        };
    });
}
