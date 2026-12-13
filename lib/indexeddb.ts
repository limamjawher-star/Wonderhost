'use client';

import { validateUploadFile } from './storage/media';

const DB_NAME = 'wonderhost_local_db';
const DB_VERSION = 1;
const STORE_RECORDS = 'records';
const STORE_MEDIA = 'media';

function openDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      let unavailable = false;
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_RECORDS)) db.createObjectStore(STORE_RECORDS);
        if (!db.objectStoreNames.contains(STORE_MEDIA)) db.createObjectStore(STORE_MEDIA);
      };
      req.onsuccess = () => {
        const db = req.result;
        if (unavailable) {
          db.close();
          return;
        }
        db.onversionchange = () => db.close();
        resolve(db);
      };
      req.onblocked = () => {
        unavailable = true;
        resolve(null);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function readValue<T>(storeName: string, key: string): Promise<T | undefined> {
  const db = await openDb();
  if (!db) return undefined;
  return new Promise((resolve) => {
    const finish = (value?: T) => {
      db.close();
      resolve(value);
    };
    try {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).get(key);
      tx.oncomplete = () => finish(req.result as T | undefined);
      tx.onabort = () => finish();
      tx.onerror = () => finish();
    } catch {
      finish();
    }
  });
}

async function writeValue(
  storeName: string,
  operation: (store: IDBObjectStore) => void
): Promise<boolean> {
  const db = await openDb();
  if (!db) return false;
  return new Promise((resolve) => {
    const finish = (committed: boolean) => {
      db.close();
      resolve(committed);
    };
    try {
      const tx = db.transaction(storeName, 'readwrite');
      tx.oncomplete = () => finish(true);
      tx.onabort = () => finish(false);
      tx.onerror = () => finish(false);
      operation(tx.objectStore(storeName));
    } catch {
      finish(false);
    }
  });
}

export function idbGetRecord<T>(key: string): Promise<T | undefined> {
  return readValue<T>(STORE_RECORDS, key);
}

export function idbSetRecord<T>(key: string, value: T): Promise<boolean> {
  return writeValue(STORE_RECORDS, (store) => { store.put(value, key); });
}

export async function idbDeleteRecord(key: string): Promise<void> {
  await writeValue(STORE_RECORDS, (store) => { store.delete(key); });
}

export function idbSaveMedia(id: string, dataUrl: string): Promise<boolean> {
  return writeValue(STORE_MEDIA, (store) => { store.put(dataUrl, id); });
}

export function idbGetMedia(id: string): Promise<string | undefined> {
  return readValue<string>(STORE_MEDIA, id);
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Could not read selected file.'));
    reader.readAsDataURL(file);
  });
}

function compressImageDataUrl(dataUrl: string, maxWidth = 1400, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    if (typeof document === 'undefined') {
      resolve(dataUrl);
      return;
    }
    const img = new Image();
    img.onload = () => {
      try {
        const scale = Math.min(1, maxWidth / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const compressed = canvas.toDataURL('image/jpeg', quality);
        resolve(compressed.length > 0 && compressed.length < dataUrl.length ? compressed : dataUrl);
      } catch {
        resolve(dataUrl);
      }
    };
    img.onerror = () => reject(new Error('Invalid or unreadable image.'));
    img.src = dataUrl;
  });
}

/**
 * Validates, compresses, and persists an uploaded photo locally in IndexedDB,
 * returning a persistent data URL that survives browser refreshes.
 */
export async function processAndStoreLocalPhoto(
  file: File,
  kind: 'property' | 'avatar' = 'property'
): Promise<{ ok: true; dataUrl: string; mediaId: string } | { ok: false; error: string }> {
  const validation = validateUploadFile(
    { name: file.name, type: file.type, size: file.size },
    kind
  );
  if (!validation.ok) {
    return { ok: false, error: validation.error };
  }

  try {
    const rawDataUrl = await readFileAsDataUrl(file);
    const dataUrl = await compressImageDataUrl(rawDataUrl, kind === 'avatar' ? 600 : 1400, 0.82);
    const mediaId = `media-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const saved = await idbSaveMedia(mediaId, dataUrl);
    if (!saved) return { ok: false, error: 'Photo could not be saved on this device. Check browser storage and try again.' };
    return { ok: true, dataUrl, mediaId };
  } catch {
    return { ok: false, error: 'Failed to process image file.' };
  }
}
