const DB_NAME = "udyamflow-document-vault";
const STORE_NAME = "files";
const DB_VERSION = 1;

type StoredDocument = { id: string; blob: Blob };

function openVault(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("Browser file storage is unavailable in this session."));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) database.createObjectStore(STORE_NAME, { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Unable to open document storage."));
  });
}

export async function storeDocument(id: string, blob: Blob): Promise<void> {
  const database = await openVault();
  await new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readwrite");
    transaction.objectStore(STORE_NAME).put({ id, blob } satisfies StoredDocument);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error || new Error("Unable to save document."));
    transaction.onabort = () => reject(transaction.error || new Error("Document save was cancelled."));
  });
  database.close();
}

export async function readDocument(id: string): Promise<Blob | null> {
  const database = await openVault();
  const blob = await new Promise<Blob | null>((resolve, reject) => {
    const request = database.transaction(STORE_NAME, "readonly").objectStore(STORE_NAME).get(id);
    request.onsuccess = () => resolve((request.result as StoredDocument | undefined)?.blob || null);
    request.onerror = () => reject(request.error || new Error("Unable to read document."));
  });
  database.close();
  return blob;
}

export async function deleteDocument(id: string): Promise<void> {
  const database = await openVault();
  await new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readwrite");
    transaction.objectStore(STORE_NAME).delete(id);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error || new Error("Unable to remove document."));
  });
  database.close();
}
