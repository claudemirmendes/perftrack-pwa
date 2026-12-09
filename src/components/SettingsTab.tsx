import { useState, useRef } from 'react';
import {
  Key,
  Download,
  Upload,
  RotateCcw,
  CheckCircle2,
  Smartphone,
  LogOut,
  User,
  RefreshCw,
  Loader2
} from 'lucide-react';
import { AppSettings, Workout } from '../types/workout';
import { exportWorkoutsToJson, parseWorkoutsFromJson } from '../lib/db';
import { FixedUser } from '../lib/auth';

interface SettingsTabProps {
  user: FixedUser;
  settings: AppSettings;
  workouts: Workout[];
  onSaveSettings: (s: AppSettings) => void;
  onReplaceWorkouts: (w: Workout[]) => Promise<void>;
  onResetSamples: () => Promise<void>;
  onSyncCloud: () => Promise<string>;
  lastUpdatedAt: string | null;
  syncing: boolean;
  onLogout: () => void;
}

export function SettingsTab({
  user,
  settings,
  workouts,
  onSaveSettings,
  onReplaceWorkouts,
  onResetSamples,
  onSyncCloud,
  lastUpdatedAt,
  syncing,
  onLogout
}: SettingsTabProps) {
  const [form, setForm] = useState<AppSettings>(settings);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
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
    a.download = `perftrack-${user.username}-${new Date().toISOString().slice(0, 10)}.json`;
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

      {/* Logged User Card */}
      <section className="bg-surface-900 border border-surface-700/70 rounded-2xl p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
            <User className="w-5 h-5 text-emerald-400" />
          </div>
          <div>
            <div className="text-sm font-semibold text-white">{user.displayName}</div>
            <div className="text-[11px] text-zinc-400">
              @{user.username} • {user.roleLabel}
            </div>
          </div>
        </div>
        <button
          onClick={onLogout}
          className="px-3 py-1.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <LogOut className="w-3.5 h-3.5" /> Sair
        </button>
      </section>

      {/* Cloud Sync Card */}
      <section className="bg-surface-900 border border-surface-700/70 rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-white">Sincronização na Nuvem</h2>
            <p className="text-[11px] text-zinc-400">
              {lastUpdatedAt
                ? `Última atualização: ${new Date(lastUpdatedAt).toLocaleString('pt-BR')}`
                : 'Ainda não sincronizado'}
            </p>
          </div>
        </div>
        <button
          type="button"
          disabled={syncing}
          onClick={async () => {
            setError(null);
            try {
              const msg = await onSyncCloud();
              setStatus(msg);
            } catch (err) {
              setError(err instanceof Error ? err.message : 'Erro ao sincronizar.');
            }
          }}
          className="w-full py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {syncing ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" /> Verificando versão mais recente...
            </>
          ) : (
            <>
              <RefreshCw className="w-3.5 h-3.5" /> Sincronizar Dados da Nuvem
            </>
          )}
        </button>
      </section>

      {/* Gemini API Key Override */}
      <form
        onSubmit={handleSaveForm}
        className="bg-surface-900 border border-surface-700/70 rounded-2xl p-4 space-y-3"
      >
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <Key className="w-4 h-4 text-emerald-400" />
          <span>Chave de IA (Opcional)</span>
        </div>

        <label className="block">
          <span className="text-[11px] text-zinc-400">
            Gemini API Key (opcional se GEMINI_API_KEY já estiver no Vercel)
          </span>
          <input
            type="password"
            placeholder="AIza..."
            value={form.openaiApiKey}
            onChange={(e) => setForm({ ...form, openaiApiKey: e.target.value })}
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
