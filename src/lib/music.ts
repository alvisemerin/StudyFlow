import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type MusicPlaylist = 'lofi' | 'space' | 'my';
export type MusicSource = 'builtin' | 'imported';

export interface MusicTrack {
  id: string;
  title: string;
  subtitle: string;
  playlist: Exclude<MusicPlaylist, 'my'> | 'my';
  source: MusicSource;
  src?: string;
  fileId?: string;
  createdAt?: number;
}

/** Originals and CC0 music. Exact third-party sources are in public/music/ATTRIBUTION.md. */
export const BUILT_IN_TRACKS: MusicTrack[] = [
  {
    id: 'rainy-notes',
    title: 'Rainy Notes',
    subtitle: 'StudyFlow original · generated lo-fi',
    playlist: 'lofi',
    source: 'builtin',
    src: './music/rainy-notes.mp3',
  },
  {
    id: 'midnight-library',
    title: 'Midnight Library',
    subtitle: 'StudyFlow original · generated lo-fi',
    playlist: 'lofi',
    source: 'builtin',
    src: './music/midnight-library.mp3',
  },
  {
    id: 'countryside',
    title: 'Countryside',
    subtitle: 'TAD · CC0 lo-fi',
    playlist: 'lofi',
    source: 'builtin',
    src: './music/countryside.mp3',
  },
  {
    id: 'rainy-forest',
    title: 'Rainy Forest',
    subtitle: 'TAD · CC0 lo-fi',
    playlist: 'lofi',
    source: 'builtin',
    src: './music/rainy-forest.mp3',
  },
  {
    id: 'chill-lofi',
    title: 'Chill Lofi',
    subtitle: 'omfgdude · CC0 jazzy lo-fi',
    playlist: 'lofi',
    source: 'builtin',
    src: './music/chill-lofi.mp3',
  },
  {
    id: 'orbital-drift',
    title: 'Orbital Drift',
    subtitle: 'StudyFlow original · generated space ambient',
    playlist: 'space',
    source: 'builtin',
    src: './music/orbital-drift.mp3',
  },
];

export const MUSIC_PLAYLISTS: Array<{ id: MusicPlaylist; label: string }> = [
  { id: 'lofi', label: 'Lo-fi' },
  { id: 'space', label: 'Space ambient' },
  { id: 'my', label: 'My tracks' },
];

export const MAX_IMPORT_FILES = 20;
export const MAX_IMPORT_FILE_BYTES = 100 * 1024 * 1024;
export const MAX_IMPORT_TOTAL_BYTES = 500 * 1024 * 1024;

const DB_NAME = 'studyflow-music';
const DB_VERSION = 1;
const BLOB_STORE = 'audio-blobs';
let libraryGeneration = 0;

function makeId() {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `music-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function openMusicDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not available in this app window.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(BLOB_STORE)) request.result.createObjectStore(BLOB_STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Could not open the music library.'));
  });
}

async function putAudioBlob(id: string, blob: Blob) {
  const db = await openMusicDb();
  await new Promise<void>((resolve, reject) => {
    const request = db.transaction(BLOB_STORE, 'readwrite').objectStore(BLOB_STORE).put(blob, id);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error || new Error('Could not save this audio file.'));
  });
  db.close();
}

export async function getImportedAudioBlob(fileId: string): Promise<Blob | null> {
  const db = await openMusicDb();
  const value = await new Promise<Blob | undefined>((resolve, reject) => {
    const request = db.transaction(BLOB_STORE, 'readonly').objectStore(BLOB_STORE).get(fileId);
    request.onsuccess = () => resolve(request.result as Blob | undefined);
    request.onerror = () => reject(request.error || new Error('Could not read this saved audio file.'));
  });
  db.close();
  return value || null;
}

async function deleteImportedAudioBlob(fileId: string) {
  const db = await openMusicDb();
  await new Promise<void>((resolve, reject) => {
    const request = db.transaction(BLOB_STORE, 'readwrite').objectStore(BLOB_STORE).delete(fileId);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error || new Error('Could not remove this saved audio file.'));
  });
  db.close();
}

export function allMusicTracks(importedTracks: MusicTrack[]) {
  return [...BUILT_IN_TRACKS, ...importedTracks];
}

export function tracksForPlaylist(playlist: MusicPlaylist, importedTracks: MusicTrack[]) {
  if (playlist === 'my') return importedTracks;
  return BUILT_IN_TRACKS.filter((track) => track.playlist === playlist);
}

export interface MusicImportResult {
  added: number;
  skipped: number;
  errors: string[];
}

interface PersistedMusicState {
  importedTracks: MusicTrack[];
  currentTrackId: string | null;
  isPlaying: boolean;
  loop: boolean;
  musicVolume: number;
}

interface MusicState extends PersistedMusicState {
  currentTime: number;
  duration: number;
  seekRequest: number | null;
  error: string | null;
  setCurrentTrack: (id: string | null) => void;
  setIsPlaying: (playing: boolean) => void;
  togglePlaying: () => void;
  setLoop: (loop: boolean) => void;
  setMusicVolume: (volume: number) => void;
  setCurrentTime: (currentTime: number) => void;
  setDuration: (duration: number) => void;
  requestSeek: (time: number) => void;
  clearSeekRequest: () => void;
  setError: (error: string | null) => void;
  importFiles: (files: File[] | FileList) => Promise<MusicImportResult>;
  removeImportedTrack: (id: string) => Promise<void>;
  resetLibrary: () => Promise<void>;
}

const cleanFileName = (name: string) => name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim() || 'Untitled track';
const hasAudioExtension = (name: string) => /\.(mp3|m4a|wav|ogg|oga|flac|aac|webm)$/i.test(name);

export const useMusic = create<MusicState>()(
  persist(
    (set, get) => ({
      importedTracks: [],
      currentTrackId: null,
      isPlaying: false,
      loop: false,
      musicVolume: 0.7,
      currentTime: 0,
      duration: 0,
      seekRequest: null,
      error: null,
      setCurrentTrack: (currentTrackId) => set({ currentTrackId, currentTime: 0, duration: 0, error: null }),
      setIsPlaying: (isPlaying) => set({ isPlaying }),
      togglePlaying: () => set({ isPlaying: !get().isPlaying }),
      setLoop: (loop) => set({ loop }),
      setMusicVolume: (musicVolume) => set({ musicVolume: Math.min(1, Math.max(0, musicVolume)) }),
      setCurrentTime: (currentTime) => set({ currentTime: Math.max(0, currentTime) }),
      setDuration: (duration) => set({ duration: Number.isFinite(duration) ? Math.max(0, duration) : 0 }),
      requestSeek: (time) => set({ seekRequest: Math.max(0, time) }),
      clearSeekRequest: () => set({ seekRequest: null }),
      setError: (error) => set({ error }),
      importFiles: async (input) => {
        const generation = libraryGeneration;
        const files = Array.from(input);
        const result: MusicImportResult = { added: 0, skipped: 0, errors: [] };
        if (!files.length) return result;
        if (files.length > MAX_IMPORT_FILES) {
          result.skipped += files.length - MAX_IMPORT_FILES;
          result.errors.push(`Choose up to ${MAX_IMPORT_FILES} files at a time.`);
        }
        let totalBytes = 0;
        const accepted: MusicTrack[] = [];
        for (const file of files.slice(0, MAX_IMPORT_FILES)) {
          if (generation !== libraryGeneration) break;
          if ((!file.type || !file.type.startsWith('audio/')) && !hasAudioExtension(file.name)) {
            result.skipped++;
            result.errors.push(`${file.name}: not a supported audio file.`);
            continue;
          }
          if (file.size > MAX_IMPORT_FILE_BYTES) {
            result.skipped++;
            result.errors.push(`${file.name}: larger than 100 MB.`);
            continue;
          }
          if (totalBytes + file.size > MAX_IMPORT_TOTAL_BYTES) {
            result.skipped++;
            result.errors.push('The import batch is limited to 500 MB.');
            continue;
          }
          const fileId = makeId();
          try {
            await putAudioBlob(fileId, file);
            if (generation !== libraryGeneration) {
              await deleteImportedAudioBlob(fileId);
              break;
            }
            totalBytes += file.size;
            accepted.push({
              id: `imported-${fileId}`,
              title: cleanFileName(file.name),
              subtitle: 'Imported locally · you own this file',
              playlist: 'my',
              source: 'imported',
              fileId,
              createdAt: Date.now(),
            });
            result.added++;
          } catch (error) {
            result.skipped++;
            result.errors.push(`${file.name}: ${error instanceof Error ? error.message : 'could not be saved.'}`);
          }
        }
        if (generation !== libraryGeneration) return { added: 0, skipped: files.length, errors: ['Import cancelled by app reset.'] };
        if (accepted.length) set({ importedTracks: [...get().importedTracks, ...accepted], error: null });
        if (result.errors.length) set({ error: result.errors[0] });
        return result;
      },
      removeImportedTrack: async (id) => {
        const track = get().importedTracks.find((item) => item.id === id);
        if (!track) return;
        if (track.fileId) {
          try {
            await deleteImportedAudioBlob(track.fileId);
          } catch (error) {
            set({ error: error instanceof Error ? error.message : 'Could not remove the saved audio file.' });
          }
        }
        const currentTrackId = get().currentTrackId === id ? null : get().currentTrackId;
        set({
          importedTracks: get().importedTracks.filter((item) => item.id !== id),
          currentTrackId,
          isPlaying: currentTrackId ? get().isPlaying : false,
          currentTime: currentTrackId ? get().currentTime : 0,
          duration: currentTrackId ? get().duration : 0,
        });
      },
      resetLibrary: async () => {
        libraryGeneration += 1;
        const db = await openMusicDb();
        try {
          await new Promise<void>((resolve, reject) => {
            const tx = db.transaction(BLOB_STORE, 'readwrite');
            tx.objectStore(BLOB_STORE).clear();
            tx.oncomplete = () => resolve();
            tx.onerror = tx.onabort = () => reject(tx.error || new Error('Could not clear imported audio.'));
          });
        } finally { db.close(); }
        set({ importedTracks: [], currentTrackId: null, isPlaying: false, loop: false,
          musicVolume: 0.7, currentTime: 0, duration: 0, seekRequest: null, error: null });
      },
    }),
    {
      name: 'studyflow-music',
      version: 1,
      partialize: (state) => ({
        importedTracks: state.importedTracks,
        currentTrackId: state.currentTrackId,
        isPlaying: state.isPlaying,
        loop: state.loop,
        musicVolume: state.musicVolume,
      } satisfies PersistedMusicState),
    },
  ),
);
