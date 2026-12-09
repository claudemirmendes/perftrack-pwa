import { AppSettings, Workout } from '../types/workout';
import { SAMPLE_WORKOUTS } from '../data/sampleWorkouts';

const DB_NAME = 'perftrack_db';
const DB_VERSION = 1;
const STORE_NAME = 'workouts';
const SETTINGS_KEY = 'perftrack_settings_v1';
const SEEDED_KEY = 'perftrack_seeded_v1';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('date', 'date', { unique: false });
        store.createIndex('type', 'type', { unique: false });
      }
    };
  });
}

export async function getAllWorkouts(): Promise<Workout[]> {
  const db = await openDB();
  const workouts = await new Promise<Workout[]>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.getAll();
    req.onsuccess = () => resolve(req.result as Workout[]);
    req.onerror = () => reject(req.error);
  });

  if (workouts.length === 0 && !localStorage.getItem(SEEDED_KEY)) {
    for (const w of SAMPLE_WORKOUTS) {
      await saveWorkout(w);
    }
    localStorage.setItem(SEEDED_KEY, 'true');
    return [...SAMPLE_WORKOUTS].sort((a, b) => b.date.localeCompare(a.date));
  }

  return workouts.sort((a, b) => b.date.localeCompare(a.date));
}

export async function saveWorkout(workout: Workout): Promise<void> {
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.put(workout);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
  localStorage.setItem(SEEDED_KEY, 'true');
}

export async function deleteWorkout(id: string): Promise<void> {
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.delete(id);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function replaceAllWorkouts(workouts: Workout[]): Promise<void> {
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.clear();
    for (const w of workouts) {
      store.put(w);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  localStorage.setItem(SEEDED_KEY, 'true');
}

export async function resetToSamples(): Promise<Workout[]> {
  await replaceAllWorkouts(SAMPLE_WORKOUTS);
  return getAllWorkouts();
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppSettings>;
      return {
        openaiApiKey: parsed.openaiApiKey || '',
        googleClientId: parsed.googleClientId || import.meta.env.VITE_GOOGLE_CLIENT_ID || '',
        googleDocId: parsed.googleDocId || '',
        lastGoogleSyncAt: parsed.lastGoogleSyncAt
      };
    }
  } catch {
    // ignore parse errors
  }
  return {
    openaiApiKey: '',
    googleClientId: import.meta.env.VITE_GOOGLE_CLIENT_ID || '',
    googleDocId: ''
  };
}

export function saveSettings(settings: AppSettings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export function exportWorkoutsToJson(workouts: Workout[]): string {
  return JSON.stringify(
    {
      app: 'PerfTrack',
      version: 1,
      exportedAt: new Date().toISOString(),
      workouts
    },
    null,
    2
  );
}

export function parseWorkoutsFromJson(jsonText: string): Workout[] {
  const parsed = JSON.parse(jsonText);
  if (Array.isArray(parsed)) {
    return parsed as Workout[];
  }
  if (parsed && Array.isArray(parsed.workouts)) {
    return parsed.workouts as Workout[];
  }
  throw new Error('Formato JSON inválido. Esperado um objeto com a lista "workouts".');
}
