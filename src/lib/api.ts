import { AiInsightReport, Workout, WorkoutType } from '../types/workout';

export async function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export async function extractWorkoutFromFile(
  file: File,
  apiKeyOverride?: string
): Promise<Partial<Workout>> {
  const fileBase64 = await fileToBase64(file);

  const res = await fetch('/api/extract-workout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fileBase64,
      mimeType: file.type || (file.name.endsWith('.pdf') ? 'application/pdf' : 'image/jpeg'),
      fileName: file.name,
      apiKeyOverride: apiKeyOverride || undefined
    })
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Falha ao extrair dados do arquivo.');
  }

  return data.workout as Partial<Workout>;
}

export async function fetchAiInsights(
  workouts: Workout[],
  modality: WorkoutType | 'all',
  apiKeyOverride?: string
): Promise<AiInsightReport> {
  const res = await fetch('/api/generate-insights', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      workouts,
      modality,
      apiKeyOverride: apiKeyOverride || undefined
    })
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Falha ao gerar insights com IA.');
  }

  return data.report as AiInsightReport;
}

export async function fetchCloudWorkouts(
  userId: string
): Promise<{ cloudEnabled: boolean; workouts: Workout[] | null; updatedAt: string | null }> {
  const res = await fetch(`/api/workouts?userId=${encodeURIComponent(userId)}`, {
    cache: 'no-store'
  });
  if (!res.ok) throw new Error('Falha ao buscar treinos na nuvem.');
  return res.json();
}

export async function saveCloudWorkouts(
  userId: string,
  workouts: Workout[],
  updatedAt: string
): Promise<{ cloudEnabled: boolean; updatedAt: string }> {
  const res = await fetch('/api/workouts', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId, workouts, updatedAt })
  });
  if (!res.ok) throw new Error('Falha ao salvar treinos na nuvem.');
  return res.json();
}
