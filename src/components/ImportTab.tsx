import { useState, useRef } from 'react';
import { Upload, Sparkles, Check, Loader2, FileText, Image as ImageIcon } from 'lucide-react';
import { Workout, WorkoutType, WORKOUT_TYPE_META } from '../types/workout';
import { extractWorkoutFromFile } from '../lib/api';

interface ImportTabProps {
  openaiApiKey: string;
  onSaveWorkout: (workout: Workout) => Promise<void>;
}

export function ImportTab({ openaiApiKey, onSaveWorkout }: ImportTabProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);

  // Editable draft form
  const [draft, setDraft] = useState<Partial<Workout> | null>(null);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setSelectedFileName(file.name);
    setError(null);
    setSavedMsg(null);
    setLoading(true);

    try {
      const extracted = await extractWorkoutFromFile(file, openaiApiKey);
      setDraft({
        id: `w-${Date.now()}`,
        type: (extracted.type as WorkoutType) || 'other',
        title: extracted.title || 'Treino Importado',
        date: extracted.date || new Date().toISOString(),
        durationSeconds: extracted.durationSeconds || 0,
        distanceKm: extracted.distanceKm ?? undefined,
        activeKcal: extracted.activeKcal ?? undefined,
        totalKcal: extracted.totalKcal ?? undefined,
        avgHr: extracted.avgHr ?? undefined,
        maxHr: extracted.maxHr ?? undefined,
        avgSpeedKmh: extracted.avgSpeedKmh ?? undefined,
        maxSpeedKmh: extracted.maxSpeedKmh ?? undefined,
        avgPaceSecondsPerKm: extracted.avgPaceSecondsPerKm ?? undefined,
        maxPaceSecondsPerKm: extracted.maxPaceSecondsPerKm ?? undefined,
        steps: extracted.steps ?? undefined,
        avgCadence: extracted.avgCadence ?? undefined,
        maxCadence: extracted.maxCadence ?? undefined,
        avgStrideCm: extracted.avgStrideCm ?? undefined,
        maxStrideCm: extracted.maxStrideCm ?? undefined,
        vitalityScore: extracted.vitalityScore ?? undefined,
        hrZones: extracted.hrZones ?? undefined,
        sourceDevice: extracted.sourceDevice ?? 'Mi Fitness',
        aiSummary: extracted.aiSummary ?? undefined,
        createdAt: new Date().toISOString()
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao ler o arquivo.');
    } finally {
      setLoading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  async function handleConfirmSave(e: React.FormEvent) {
    e.preventDefault();
    if (!draft) return;

    const workout: Workout = {
      id: draft.id || `w-${Date.now()}`,
      type: (draft.type as WorkoutType) || 'other',
      title: draft.title || 'Treino',
      date: draft.date || new Date().toISOString(),
      durationSeconds: Number(draft.durationSeconds) || 0,
      distanceKm: draft.distanceKm ? Number(draft.distanceKm) : undefined,
      activeKcal: draft.activeKcal ? Number(draft.activeKcal) : undefined,
      totalKcal: draft.totalKcal ? Number(draft.totalKcal) : undefined,
      avgHr: draft.avgHr ? Number(draft.avgHr) : undefined,
      maxHr: draft.maxHr ? Number(draft.maxHr) : undefined,
      avgSpeedKmh: draft.avgSpeedKmh ? Number(draft.avgSpeedKmh) : undefined,
      maxSpeedKmh: draft.maxSpeedKmh ? Number(draft.maxSpeedKmh) : undefined,
      avgPaceSecondsPerKm: draft.avgPaceSecondsPerKm ? Number(draft.avgPaceSecondsPerKm) : undefined,
      maxPaceSecondsPerKm: draft.maxPaceSecondsPerKm ? Number(draft.maxPaceSecondsPerKm) : undefined,
      steps: draft.steps ? Number(draft.steps) : undefined,
      avgCadence: draft.avgCadence ? Number(draft.avgCadence) : undefined,
      maxCadence: draft.maxCadence ? Number(draft.maxCadence) : undefined,
      avgStrideCm: draft.avgStrideCm ? Number(draft.avgStrideCm) : undefined,
      maxStrideCm: draft.maxStrideCm ? Number(draft.maxStrideCm) : undefined,
      vitalityScore: draft.vitalityScore ? Number(draft.vitalityScore) : undefined,
      hrZones: draft.hrZones,
      sourceDevice: draft.sourceDevice,
      notes: draft.notes,
      aiSummary: draft.aiSummary,
      createdAt: draft.createdAt || new Date().toISOString()
    };

    await onSaveWorkout(workout);
    setSavedMsg('Treino salvo no seu histórico local!');
    setDraft(null);
    setSelectedFileName(null);
  }

  return (
    <div className="space-y-5 pb-6">
      {/* Upload Card */}
      <div className="bg-surface-900 border border-dashed border-emerald-500/40 rounded-2xl p-6 text-center space-y-3">
        <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center mx-auto">
          {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : <Upload className="w-6 h-6" />}
        </div>
        <div>
          <h2 className="text-base font-semibold text-white">Importar Print (JPG) ou PDF</h2>
          <p className="text-xs text-zinc-400 mt-1">
            A IA identifica automaticamente se é Ciclismo, Esteira, Força ou Corrida e extrai todas
            as métricas do Mi Fitness.
          </p>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,application/pdf"
          onChange={handleFileChange}
          className="hidden"
        />

        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={loading}
          className="w-full py-3 rounded-xl bg-emerald-500 text-zinc-950 font-semibold text-sm active:scale-[0.99] transition disabled:opacity-50"
        >
          {loading ? 'Lendo arquivo com Gemini IA...' : 'Selecionar JPG ou PDF'}
        </button>

        <div className="flex items-center justify-center gap-4 text-[11px] text-zinc-500 pt-1">
          <span className="inline-flex items-center gap-1">
            <ImageIcon className="w-3.5 h-3.5" /> Prints Mi Fitness
          </span>
          <span className="inline-flex items-center gap-1">
            <FileText className="w-3.5 h-3.5" /> Relatórios PDF
          </span>
        </div>

        {selectedFileName && (
          <div className="text-xs text-zinc-400 truncate">Arquivo: {selectedFileName}</div>
        )}
      </div>

      {error && (
        <div className="bg-rose-950/40 border border-rose-500/30 text-rose-300 text-xs rounded-2xl p-3.5">
          {error}
        </div>
      )}

      {savedMsg && (
        <div className="bg-emerald-950/40 border border-emerald-500/30 text-emerald-300 text-xs rounded-2xl p-3.5 flex items-center gap-2">
          <Check className="w-4 h-4" />
          {savedMsg}
        </div>
      )}

      {/* Review & Confirm Form */}
      {draft && (
        <form
          onSubmit={handleConfirmSave}
          className="bg-surface-900 border border-surface-700 rounded-2xl p-4 space-y-4"
        >
          <div className="flex items-center gap-2 text-emerald-400 text-xs font-semibold">
            <Sparkles className="w-4 h-4" />
            <span>Dados extraídos — confira antes de salvar</span>
          </div>

          {draft.aiSummary && (
            <p className="text-xs text-zinc-300 bg-surface-950/70 rounded-xl p-2.5 border border-surface-700/60">
              {draft.aiSummary}
            </p>
          )}

          <div className="grid grid-cols-2 gap-3">
            <label className="col-span-2 block">
              <span className="text-[11px] text-zinc-400">Modalidade Detectada</span>
              <select
                value={draft.type || 'other'}
                onChange={(e) => setDraft({ ...draft, type: e.target.value as WorkoutType })}
                className="mt-1 w-full bg-surface-800 border border-surface-700 rounded-xl px-3 py-2 text-sm text-white"
              >
                {(Object.keys(WORKOUT_TYPE_META) as WorkoutType[]).map((k) => (
                  <option key={k} value={k}>
                    {WORKOUT_TYPE_META[k].label}
                  </option>
                ))}
              </select>
            </label>

            <label className="col-span-2 block">
              <span className="text-[11px] text-zinc-400">Título</span>
              <input
                type="text"
                value={draft.title || ''}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                className="mt-1 w-full bg-surface-800 border border-surface-700 rounded-xl px-3 py-2 text-sm text-white"
              />
            </label>

            <label className="block">
              <span className="text-[11px] text-zinc-400">Duração (seg)</span>
              <input
                type="number"
                value={draft.durationSeconds ?? ''}
                onChange={(e) => setDraft({ ...draft, durationSeconds: Number(e.target.value) })}
                className="mt-1 w-full bg-surface-800 border border-surface-700 rounded-xl px-3 py-2 text-sm text-white"
              />
            </label>

            <label className="block">
              <span className="text-[11px] text-zinc-400">Distância (km)</span>
              <input
                type="number"
                step="0.01"
                value={draft.distanceKm ?? ''}
                onChange={(e) =>
                  setDraft({ ...draft, distanceKm: e.target.value ? Number(e.target.value) : undefined })
                }
                className="mt-1 w-full bg-surface-800 border border-surface-700 rounded-xl px-3 py-2 text-sm text-white"
              />
            </label>

            <label className="block">
              <span className="text-[11px] text-zinc-400">Calorias Ativas</span>
              <input
                type="number"
                value={draft.activeKcal ?? ''}
                onChange={(e) =>
                  setDraft({ ...draft, activeKcal: e.target.value ? Number(e.target.value) : undefined })
                }
                className="mt-1 w-full bg-surface-800 border border-surface-700 rounded-xl px-3 py-2 text-sm text-white"
              />
            </label>

            <label className="block">
              <span className="text-[11px] text-zinc-400">FC Média (bpm)</span>
              <input
                type="number"
                value={draft.avgHr ?? ''}
                onChange={(e) =>
                  setDraft({ ...draft, avgHr: e.target.value ? Number(e.target.value) : undefined })
                }
                className="mt-1 w-full bg-surface-800 border border-surface-700 rounded-xl px-3 py-2 text-sm text-white"
              />
            </label>

            <label className="block">
              <span className="text-[11px] text-zinc-400">FC Máxima (bpm)</span>
              <input
                type="number"
                value={draft.maxHr ?? ''}
                onChange={(e) =>
                  setDraft({ ...draft, maxHr: e.target.value ? Number(e.target.value) : undefined })
                }
                className="mt-1 w-full bg-surface-800 border border-surface-700 rounded-xl px-3 py-2 text-sm text-white"
              />
            </label>

            <label className="block">
              <span className="text-[11px] text-zinc-400">Vitality Score</span>
              <input
                type="number"
                value={draft.vitalityScore ?? ''}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    vitalityScore: e.target.value ? Number(e.target.value) : undefined
                  })
                }
                className="mt-1 w-full bg-surface-800 border border-surface-700 rounded-xl px-3 py-2 text-sm text-white"
              />
            </label>
          </div>

          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-emerald-500 text-zinc-950 font-semibold text-sm"
          >
            Salvar Treino no Histórico
          </button>
        </form>
      )}
    </div>
  );
}
