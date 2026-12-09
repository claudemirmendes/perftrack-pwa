import { useState, useRef } from 'react';
import {
  Key,
  CloudUpload,
  CloudDownload,
  Download,
  Upload,
  RotateCcw,
  CheckCircle2,
  Loader2,
  Smartphone
} from 'lucide-react';
import { AppSettings, Workout } from '../types/workout';
import { exportWorkoutsToJson, parseWorkoutsFromJson } from '../lib/db';
import {
  requestGoogleAccessToken,
  syncPullFromGoogleDocs,
  syncPushToGoogleDocs
} from '../lib/api';

interface SettingsTabProps {
  settings: AppSettings;
  workouts: Workout[];
  onSaveSettings: (s: AppSettings) => void;
  onReplaceWorkouts: (w: Workout[]) => Promise<void>;
  onResetSamples: () => Promise<void>;
}

export function SettingsTab({
  settings,
  workouts,
  onSaveSettings,
  onReplaceWorkouts,
  onResetSamples
}: SettingsTabProps) {
  const [form, setForm] = useState<AppSettings>(settings);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const jsonInputRef = useRef<HTMLInputElement>(null);

  function handleSaveForm(e: React.FormEvent) {
    e.preventDefault();
    onSaveSettings(form);
    setError(null);
    setStatus('Configurações salvas localmente no aparelho.');
  }

  function handleDownloadJson() {
    const json = exportWorkoutsToJson(workouts);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `perftrack-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatus('Backup JSON baixado!');
  }

  async function handleImportJsonFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseWorkoutsFromJson(text);
      await onReplaceWorkouts(parsed);
      setError(null);
      setStatus(`${parsed.length} treinos restaurados do arquivo JSON!`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao importar JSON.');
    }
    if (jsonInputRef.current) jsonInputRef.current.value = '';
  }

  async function handleGoogleSync(direction: 'push' | 'pull') {
    setSyncing(true);
    setError(null);
    setStatus(null);
    try {
      const token = await requestGoogleAccessToken(form.googleClientId);
      if (direction === 'push') {
        const jsonPayload = exportWorkoutsToJson(workouts);
        const result = await syncPushToGoogleDocs(token, jsonPayload, form.googleDocId);
        const updated: AppSettings = {
          ...form,
          googleDocId: result.docId,
          lastGoogleSyncAt: result.syncedAt
        };
        setForm(updated);
        onSaveSettings(updated);
        setStatus(`Sincronizado com Google Docs! (ID: ${result.docId.slice(0, 12)}...)`);
      } else {
        if (!form.googleDocId) {
          throw new Error('Informe o ID do Google Doc antes de restaurar.');
        }
        const jsonText = await syncPullFromGoogleDocs(token, form.googleDocId);
        const parsed = parseWorkoutsFromJson(jsonText);
        await onReplaceWorkouts(parsed);
        setStatus(`${parsed.length} treinos restaurados do Google Docs!`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro na sincronização com Google Docs.');
    } finally {
      setSyncing(false);
    }
  }

  return (
    <div className="space-y-5 pb-6">
      {status && (
        <div className="bg-emerald-950/40 border border-emerald-500/30 text-emerald-300 text-xs rounded-2xl p-3 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{status}</span>
        </div>
      )}

      {error && (
        <div className="bg-rose-950/40 border border-rose-500/30 text-rose-300 text-xs rounded-2xl p-3">
          {error}
        </div>
      )}

      {/* API Keys & Google Docs Config */}
      <form
        onSubmit={handleSaveForm}
        className="bg-surface-900 border border-surface-700/70 rounded-2xl p-4 space-y-3"
      >
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <Key className="w-4 h-4 text-emerald-400" />
          <span>Chaves & Integrações</span>
        </div>

        <label className="block">
          <span className="text-[11px] text-zinc-400">
            OpenAI / Gemini API Key (opcional se GEMINI_API_KEY já estiver no Vercel)
          </span>
          <input
            type="password"
            placeholder="AIza..."
            value={form.openaiApiKey}
            onChange={(e) => setForm({ ...form, openaiApiKey: e.target.value })}
            className="mt-1 w-full bg-surface-800 border border-surface-700 rounded-xl px-3 py-2 text-xs text-white"
          />
        </label>

        <label className="block">
          <span className="text-[11px] text-zinc-400">Google OAuth Client ID (para Google Docs)</span>
          <input
            type="text"
            placeholder="123456-xxx.apps.googleusercontent.com"
            value={form.googleClientId}
            onChange={(e) => setForm({ ...form, googleClientId: e.target.value })}
            className="mt-1 w-full bg-surface-800 border border-surface-700 rounded-xl px-3 py-2 text-xs text-white"
          />
        </label>

        <label className="block">
          <span className="text-[11px] text-zinc-400">
            Google Doc ID (gerado automaticamente no 1º envio)
          </span>
          <input
            type="text"
            placeholder="Deixe vazio para criar um novo documento"
            value={form.googleDocId}
            onChange={(e) => setForm({ ...form, googleDocId: e.target.value })}
            className="mt-1 w-full bg-surface-800 border border-surface-700 rounded-xl px-3 py-2 text-xs text-white"
          />
        </label>

        <button
          type="submit"
          className="w-full py-2.5 rounded-xl bg-emerald-500 text-zinc-950 font-semibold text-xs"
        >
          Salvar Configurações
        </button>
      </form>

      {/* Google Docs Sync */}
      <section className="bg-surface-900 border border-surface-700/70 rounded-2xl p-4 space-y-3">
        <h2 className="text-sm font-semibold text-white">Sincronizar JSON via Google Docs</h2>
        <p className="text-xs text-zinc-400">
          Salve ou restaure todo o seu histórico em um Google Doc dedicado na sua conta Google.
        </p>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            onClick={() => handleGoogleSync('push')}
            disabled={syncing}
            className="py-2.5 px-3 rounded-xl bg-blue-500/15 border border-blue-500/30 text-blue-300 text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            {syncing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CloudUpload className="w-3.5 h-3.5" />}
            Enviar p/ Docs
          </button>
          <button
            onClick={() => handleGoogleSync('pull')}
            disabled={syncing}
            className="py-2.5 px-3 rounded-xl bg-surface-800 border border-surface-700 text-zinc-200 text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            {syncing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CloudDownload className="w-3.5 h-3.5" />}
            Restaurar Docs
          </button>
        </div>
      </section>

      {/* Local JSON Backup */}
      <section className="bg-surface-900 border border-surface-700/70 rounded-2xl p-4 space-y-3">
        <h2 className="text-sm font-semibold text-white">Backup Local (JSON)</h2>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            onClick={handleDownloadJson}
            className="py-2.5 px-3 rounded-xl bg-surface-800 border border-surface-700 text-zinc-200 text-xs font-semibold flex items-center justify-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" /> Exportar JSON
          </button>
          <button
            onClick={() => jsonInputRef.current?.click()}
            className="py-2.5 px-3 rounded-xl bg-surface-800 border border-surface-700 text-zinc-200 text-xs font-semibold flex items-center justify-center gap-1.5"
          >
            <Upload className="w-3.5 h-3.5" /> Importar JSON
          </button>
          <input
            ref={jsonInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportJsonFile}
            className="hidden"
          />
        </div>

        <button
          onClick={async () => {
            await onResetSamples();
            setStatus('3 treinos de exemplo recarregados (Ciclismo, Força e Esteira).');
          }}
          className="w-full py-2 rounded-xl bg-surface-800/60 border border-surface-700 text-zinc-400 text-xs flex items-center justify-center gap-1.5"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Recarregar 3 treinos dos seus prints
        </button>
      </section>

      {/* iOS Install Tip */}
      <section className="bg-surface-900 border border-surface-700/70 rounded-2xl p-4 space-y-1.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-white">
          <Smartphone className="w-4 h-4 text-emerald-400" />
          <span>Instalar no iPhone (iOS)</span>
        </div>
        <p className="text-xs text-zinc-400 leading-relaxed">
          Abra a URL do Vercel no <strong>Safari</strong>, toque no botão{' '}
          <strong>Compartilhar</strong> e selecione <strong>Adicionar à Tela de Início</strong>.
        </p>
      </section>
    </div>
  );
}
