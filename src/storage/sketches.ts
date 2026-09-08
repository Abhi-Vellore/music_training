import { openDB, type DBSchema } from 'idb';
import type { Sketch } from './types';

interface CommuteDB extends DBSchema {
  sketches: {
    key: string;
    value: Sketch;
    indexes: { 'by-createdAt': number };
  };
}

const dbPromise = openDB<CommuteDB>('commute-music', 1, {
  upgrade(db) {
    const store = db.createObjectStore('sketches', { keyPath: 'id' });
    store.createIndex('by-createdAt', 'createdAt');
  },
});

export async function saveSketch(sketch: Sketch): Promise<void> {
  const db = await dbPromise;
  await db.put('sketches', sketch);
}

export async function getSketch(id: string): Promise<Sketch | undefined> {
  const db = await dbPromise;
  return db.get('sketches', id);
}

export async function allSketches(): Promise<Sketch[]> {
  const db = await dbPromise;
  return db.getAllFromIndex('sketches', 'by-createdAt');
}

export async function unreviewedSketches(): Promise<Sketch[]> {
  const all = await allSketches();
  return all.filter((s) => !s.reviewed);
}

/** Call once on first launch so iOS doesn't evict IndexedDB. */
export async function requestPersistence(): Promise<boolean> {
  if (navigator.storage?.persist) {
    return navigator.storage.persist();
  }
  return false;
}
