import { openDB, type DBSchema } from 'idb';
import type { Song } from '../song/model';

interface SongDB extends DBSchema {
  songs: { key: string; value: Song; indexes: { 'by-updated': number } };
}

let db: ReturnType<typeof openDB<SongDB>> | null = null;
const open = () =>
  (db ??= openDB<SongDB>('music-songs', 1, {
    upgrade(d) {
      d.createObjectStore('songs', { keyPath: 'id' }).createIndex('by-updated', 'updatedAt');
    },
  }));

export async function saveSong(song: Song): Promise<void> {
  await (await open()).put('songs', { ...song, updatedAt: Date.now() });
}

export async function getSong(id: string): Promise<Song | undefined> {
  return (await open()).get('songs', id);
}

export async function listSongs(): Promise<Song[]> {
  const all = await (await open()).getAllFromIndex('songs', 'by-updated');
  return all.reverse();
}

export async function deleteSong(id: string): Promise<void> {
  await (await open()).delete('songs', id);
}

/** Asks the browser not to evict saved songs between visits. */
export async function requestPersistence(): Promise<boolean> {
  return navigator.storage?.persist ? navigator.storage.persist() : false;
}
