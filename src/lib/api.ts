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

declare global {
  interface Window {
    google?: {
      accounts: {
        oauth2: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (resp: { access_token?: string; error?: string }) => void;
          }) => { requestAccessToken: () => void };
        };
      };
    };
  }
}

export function requestGoogleAccessToken(clientId: string): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!window.google?.accounts?.oauth2) {
      reject(new Error('Google Identity Services ainda não carregou. Verifique sua conexão.'));
      return;
    }
    if (!clientId) {
      reject(new Error('Configure o Google Client ID nas Configurações antes de sincronizar.'));
      return;
    }
    const client = window.google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: 'https://www.googleapis.com/auth/documents https://www.googleapis.com/auth/drive.file',
      callback: (resp) => {
        if (resp.error || !resp.access_token) {
          reject(new Error(resp.error || 'Autorização Google cancelada.'));
        } else {
          resolve(resp.access_token);
        }
      }
    });
    client.requestAccessToken();
  });
}

export async function syncPushToGoogleDocs(
  accessToken: string,
  jsonPayload: string,
  docId?: string
): Promise<{ docId: string; syncedAt: string }> {
  const res = await fetch('/api/google-docs-sync', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'push', accessToken, docId: docId || undefined, jsonPayload })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Erro ao enviar backup para o Google Docs.');
  return data;
}

export async function syncPullFromGoogleDocs(
  accessToken: string,
  docId: string
): Promise<string> {
  const res = await fetch('/api/google-docs-sync', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'pull', accessToken, docId })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Erro ao restaurar backup do Google Docs.');
  return data.jsonText as string;
}
