import { AppSettings, Workout } from '../types/workout';
import { SAMPLE_WORKOUTS } from '../data/sampleWorkouts';

const DB_VERSION = 1;
const STORE_NAME = 'workouts';

function openDB(userId: string): Promise<IDBDatabase> {
  const dbName = `perftrack_db_${userId}`;
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(dbName, DB_VERSION);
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

export async function getAllWorkouts(userId: string): Promise<Workout[]> {
  const db = await openDB(userId);
  const seededKey = `perftrack_seeded_${userId}_v1`;
  const workouts = await new Promise<Workout[]>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.getAll();
    req.onsuccess = () => resolve(req.result as Workout[]);
    req.onerror = () => reject(req.error);
  });

  if (workouts.length === 0 && !localStorage.getItem(seededKey)) {
    for (const w of SAMPLE_WORKOUTS) {
      await saveWorkout(userId, w);
    }
    localStorage.setItem(seededKey, 'true');
    return [...SAMPLE_WORKOUTS].sort((a, b) => b.date.localeCompare(a.date));
  }

  return workouts.sort((a, b) => b.date.localeCompare(a.date));
}

export async function saveWorkout(userId: string, workout: Workout): Promise<void> {
  const db = await openDB(userId);
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.put(workout);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
  localStorage.setItem(`perftrack_seeded_${userId}_v1`, 'true');
}

export async function deleteWorkout(userId: string, id: string): Promise<void> {
  const db = await openDB(userId);
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.delete(id);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function replaceAllWorkouts(userId: string, workouts: Workout[]): Promise<void> {
  const db = await openDB(userId);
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
  localStorage.setItem(`perftrack_seeded_${userId}_v1`, 'true');
}

export async function resetToSamples(userId: string): Promise<Workout[]> {
  await replaceAllWorkouts(userId, SAMPLE_WORKOUTS);
  return getAllWorkouts(userId);
}

export function getLocalUpdatedAt(userId: string): string | null {
  return localStorage.getItem(`perftrack_updated_at_${userId}_v1`);
}

export function setLocalUpdatedAt(userId: string, iso: string): void {
  localStorage.setItem(`perftrack_updated_at_${userId}_v1`, iso);
}

export function loadSettings(userId: string): AppSettings {
  try {
    const raw = localStorage.getItem(`perftrack_settings_${userId}_v1`);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppSettings>;
      return { openaiApiKey: parsed.openaiApiKey || '' };
    }
  } catch {
    // ignore
  }
  return { openaiApiKey: '' };
}

export function saveSettings(userId: string, settings: AppSettings): void {
  localStorage.setItem(`perftrack_settings_${userId}_v1`, JSON.stringify(settings));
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
