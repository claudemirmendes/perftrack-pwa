import { Trash2, Heart, Flame, Clock, Gauge, Footprints } from 'lucide-react';
import { WORKOUT_TYPE_META, Workout } from '../types/workout';
import { formatDateShort, formatDuration, formatPace } from '../lib/analytics';

interface HistoryTabProps {
  workouts: Workout[];
  onDelete: (id: string) => Promise<void>;
}

export function HistoryTab({ workouts, onDelete }: HistoryTabProps) {
  if (workouts.length === 0) {
    return (
      <div className="bg-surface-900 border border-surface-700/70 rounded-2xl p-8 text-center text-sm text-zinc-400">
        Nenhum treino registrado ainda. Use a aba <strong>Importar</strong> para enviar um print ou PDF.
      </div>
    );
  }

  return (
    <div className="space-y-3 pb-6">
      {workouts.map((w) => {
        const meta = WORKOUT_TYPE_META[w.type] || WORKOUT_TYPE_META.other;
        const z = w.hrZones;
        const zTotal = z
          ? z.lightSeconds + z.intensiveSeconds + z.aerobicSeconds + z.anaerobicSeconds + z.vo2MaxSeconds
          : 0;

        return (
          <article
            key={w.id}
            className="bg-surface-900 border border-surface-700/70 rounded-2xl p-4 space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <span
                  className={`inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full border ${meta.bgClass} ${meta.borderClass}`}
                >
                  {meta.label}
                </span>
                <h3 className="text-sm font-semibold text-white mt-1.5">{w.title}</h3>
                <div className="text-[11px] text-zinc-500">
                  {formatDateShort(w.date)} {w.sourceDevice ? `• ${w.sourceDevice}` : ''}
                </div>
              </div>
              <button
                onClick={() => onDelete(w.id)}
                className="p-2 text-zinc-500 hover:text-rose-400 transition"
                aria-label="Excluir treino"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="bg-surface-800/80 rounded-xl p-2">
                <div className="text-[10px] text-zinc-400 flex items-center gap-1">
                  <Clock className="w-3 h-3 text-blue-400" /> Tempo
                </div>
                <div className="font-semibold text-white mt-0.5">{formatDuration(w.durationSeconds)}</div>
              </div>

              {w.distanceKm !== undefined && (
                <div className="bg-surface-800/80 rounded-xl p-2">
                  <div className="text-[10px] text-zinc-400">Distância</div>
                  <div className="font-semibold text-white mt-0.5">{w.distanceKm.toFixed(2)} km</div>
                </div>
              )}

              <div className="bg-surface-800/80 rounded-xl p-2">
                <div className="text-[10px] text-zinc-400 flex items-center gap-1">
                  <Flame className="w-3 h-3 text-amber-400" /> Calorias
                </div>
                <div className="font-semibold text-white mt-0.5">
                  {w.activeKcal || w.totalKcal || '--'} kcal
                </div>
              </div>

              <div className="bg-surface-800/80 rounded-xl p-2">
                <div className="text-[10px] text-zinc-400 flex items-center gap-1">
                  <Heart className="w-3 h-3 text-rose-400" /> FC Média
                </div>
                <div className="font-semibold text-white mt-0.5">
                  {w.avgHr ? `${w.avgHr} bpm` : '--'}
                </div>
              </div>

              {w.avgSpeedKmh !== undefined && (
                <div className="bg-surface-800/80 rounded-xl p-2">
                  <div className="text-[10px] text-zinc-400 flex items-center gap-1">
                    <Gauge className="w-3 h-3 text-emerald-400" /> Vel. Média
                  </div>
                  <div className="font-semibold text-white mt-0.5">{w.avgSpeedKmh} km/h</div>
                </div>
              )}

              {w.avgPaceSecondsPerKm !== undefined && (
                <div className="bg-surface-800/80 rounded-xl p-2">
                  <div className="text-[10px] text-zinc-400">Pace Médio</div>
                  <div className="font-semibold text-white mt-0.5">
                    {formatPace(w.avgPaceSecondsPerKm)}
                  </div>
                </div>
              )}

              {w.avgCadence !== undefined && (
                <div className="bg-surface-800/80 rounded-xl p-2">
                  <div className="text-[10px] text-zinc-400 flex items-center gap-1">
                    <Footprints className="w-3 h-3 text-amber-400" /> Cadência
                  </div>
                  <div className="font-semibold text-white mt-0.5">{w.avgCadence} spm</div>
                </div>
              )}

              {w.vitalityScore !== undefined && (
                <div className="bg-surface-800/80 rounded-xl p-2">
                  <div className="text-[10px] text-zinc-400">Vitality</div>
                  <div className="font-semibold text-emerald-400 mt-0.5">+{w.vitalityScore}</div>
                </div>
              )}
            </div>

            {/* HR Zones Stacked Bar */}
            {z && zTotal > 0 && (
              <div className="space-y-1">
                <div className="text-[10px] text-zinc-400">Zonas de FC</div>
                <div className="h-2 w-full rounded-full overflow-hidden flex bg-surface-800">
                  <div style={{ width: `${(z.lightSeconds / zTotal) * 100}%` }} className="bg-sky-400" />
                  <div style={{ width: `${(z.intensiveSeconds / zTotal) * 100}%` }} className="bg-emerald-400" />
                  <div style={{ width: `${(z.aerobicSeconds / zTotal) * 100}%` }} className="bg-amber-400" />
                  <div style={{ width: `${(z.anaerobicSeconds / zTotal) * 100}%` }} className="bg-orange-500" />
                  <div style={{ width: `${(z.vo2MaxSeconds / zTotal) * 100}%` }} className="bg-rose-500" />
                </div>
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}
