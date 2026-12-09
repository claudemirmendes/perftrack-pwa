import { useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';
import {
  TrendingUp,
  TrendingDown,
  Sparkles,
  Activity,
  Flame,
  Heart,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Info,
  Loader2,
  HelpCircle,
  X
} from 'lucide-react';
import {
  AiInsightReport,
  WORKOUT_TYPE_META,
  Workout,
  WorkoutType
} from '../types/workout';
import {
  computeEvolutionMetrics,
  formatDateShort,
  formatDuration,
  generateLocalInsights
} from '../lib/analytics';
import { fetchAiInsights } from '../lib/api';

interface DashboardTabProps {
  workouts: Workout[];
  openaiApiKey: string;
}

const MODALITIES: Array<{ key: WorkoutType | 'all'; label: string }> = [
  { key: 'all', label: 'Todos' },
  { key: 'cycling', label: 'Ciclismo' },
  { key: 'treadmill', label: 'Esteira' },
  { key: 'strength', label: 'Força' },
  { key: 'running', label: 'Corrida' }
];

interface ChartCardProps {
  title: string;
  subtitle: string;
  tipTitle: string;
  tipBody: string;
  children: React.ReactNode;
}

function ChartCard({ title, subtitle, tipTitle, tipBody, children }: ChartCardProps) {
  const [showTip, setShowTip] = useState(false);

  return (
    <section className="bg-surface-900 border border-surface-700/70 rounded-2xl p-4 space-y-3 relative">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-zinc-100">{title}</h2>
          <p className="text-[11px] text-zinc-500">{subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => setShowTip((v) => !v)}
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium border transition ${
            showTip
              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
              : 'bg-surface-800 text-zinc-300 border-surface-700'
          }`}
          aria-label={`Dica sobre ${title}`}
        >
          {showTip ? <X className="w-3 h-3" /> : <HelpCircle className="w-3 h-3 text-emerald-400" />}
          <span>Dica</span>
        </button>
      </div>

      {showTip && (
        <div className="bg-emerald-950/40 border border-emerald-500/30 rounded-xl p-3 text-xs space-y-1">
          <div className="font-semibold text-emerald-300">{tipTitle}</div>
          <p className="text-zinc-300 leading-relaxed">{tipBody}</p>
        </div>
      )}

      {children}
    </section>
  );
}

interface CustomTipProps {
  active?: boolean;
  payload?: Array<{ name?: string; value?: number; color?: string }>;
  label?: string;
  improvementTip: string;
}

function IndicatorTooltip({ active, payload, label, improvementTip }: CustomTipProps) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="bg-[#121216] border border-surface-700 rounded-xl p-2.5 shadow-xl max-w-[220px] space-y-1.5">
      <div className="text-[11px] font-semibold text-zinc-200">{label}</div>
      <div className="space-y-0.5">
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-3 text-[11px]">
            <span style={{ color: entry.color || '#e4e4e7' }}>{entry.name}:</span>
            <span className="font-semibold text-white">{entry.value}</span>
          </div>
        ))}
      </div>
      <div className="pt-1 border-t border-surface-700 text-[10px] text-emerald-400 leading-snug">
        💡 {improvementTip}
      </div>
    </div>
  );
}

export function DashboardTab({ workouts, openaiApiKey }: DashboardTabProps) {
  const [modality, setModality] = useState<WorkoutType | 'all'>('all');
  const [aiReport, setAiReport] = useState<AiInsightReport | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const filtered = (modality === 'all' ? workouts : workouts.filter((w) => w.type === modality))
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date));

  const evolutionMetrics = computeEvolutionMetrics(workouts, modality);
  const localInsights = generateLocalInsights(workouts, modality);

  const totalWorkouts = filtered.length;
  const totalKcal = filtered.reduce((acc, w) => acc + (w.activeKcal || w.totalKcal || 0), 0);
  const totalDuration = filtered.reduce((acc, w) => acc + w.durationSeconds, 0);
  const avgHr = filtered.filter((w) => w.avgHr).length
    ? Math.round(
        filtered.reduce((acc, w) => acc + (w.avgHr || 0), 0) /
          filtered.filter((w) => w.avgHr).length
      )
    : 0;

  const chartData = filtered.map((w) => ({
    date: formatDateShort(w.date),
    avgHr: w.avgHr || 0,
    maxHr: w.maxHr || 0,
    kcal: w.activeKcal || w.totalKcal || 0,
    speed: w.avgSpeedKmh || 0,
    paceMin: w.avgPaceSecondsPerKm ? Number((w.avgPaceSecondsPerKm / 60).toFixed(2)) : 0,
    durationMin: Math.round(w.durationSeconds / 60),
    vitality: w.vitalityScore || 0
  }));

  // Aggregate HR zones in minutes
  const zonesAgg = filtered.reduce(
    (acc, w) => {
      if (w.hrZones) {
        acc.light += w.hrZones.lightSeconds / 60;
        acc.intensive += w.hrZones.intensiveSeconds / 60;
        acc.aerobic += w.hrZones.aerobicSeconds / 60;
        acc.anaerobic += w.hrZones.anaerobicSeconds / 60;
        acc.vo2 += w.hrZones.vo2MaxSeconds / 60;
      }
      return acc;
    },
    { light: 0, intensive: 0, aerobic: 0, anaerobic: 0, vo2: 0 }
  );

  const zonesChartData = [
    { zone: 'Leve', min: Math.round(zonesAgg.light) },
    { zone: 'Intens.', min: Math.round(zonesAgg.intensive) },
    { zone: 'Aerób.', min: Math.round(zonesAgg.aerobic) },
    { zone: 'Anaer.', min: Math.round(zonesAgg.anaerobic) },
    { zone: 'VO2', min: Math.round(zonesAgg.vo2) }
  ];

  const hasZoneData = zonesChartData.some((z) => z.min > 0);
  const hasPaceOrSpeed = chartData.some((d) => d.speed > 0 || d.paceMin > 0);

  async function handleGenerateAiInsight() {
    setAiLoading(true);
    setAiError(null);
    try {
      const report = await fetchAiInsights(filtered, modality, openaiApiKey);
      setAiReport(report);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Erro ao consultar IA.');
    } finally {
      setAiLoading(false);
    }
  }

  return (
    <div className="space-y-5 pb-6">
      {/* Modality filter pills */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {MODALITIES.map((m) => {
          const active = modality === m.key;
          return (
            <button
              key={m.key}
              onClick={() => {
                setModality(m.key);
                setAiReport(null);
              }}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition ${
                active
                  ? 'bg-emerald-500 text-zinc-950 font-semibold'
                  : 'bg-surface-800 text-zinc-400 border border-surface-700'
              }`}
            >
              {m.label}
            </button>
          );
        })}
      </div>

      {/* Summary KPI strip */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-surface-900 border border-surface-700/70 rounded-2xl p-3.5">
          <div className="flex items-center gap-1.5 text-zinc-400 text-xs mb-1">
            <Activity className="w-3.5 h-3.5 text-emerald-400" />
            <span>Treinos</span>
          </div>
          <div className="text-2xl font-bold text-white">{totalWorkouts}</div>
          <div className="text-[11px] text-zinc-500 mt-0.5">
            {modality === 'all' ? 'Todas modalidades' : WORKOUT_TYPE_META[modality].label}
          </div>
        </div>

        <div className="bg-surface-900 border border-surface-700/70 rounded-2xl p-3.5">
          <div className="flex items-center gap-1.5 text-zinc-400 text-xs mb-1">
            <Clock className="w-3.5 h-3.5 text-blue-400" />
            <span>Tempo Total</span>
          </div>
          <div className="text-2xl font-bold text-white">{formatDuration(totalDuration)}</div>
          <div className="text-[11px] text-zinc-500 mt-0.5">Acumulado</div>
        </div>

        <div className="bg-surface-900 border border-surface-700/70 rounded-2xl p-3.5">
          <div className="flex items-center gap-1.5 text-zinc-400 text-xs mb-1">
            <Flame className="w-3.5 h-3.5 text-amber-400" />
            <span>Calorias Ativas</span>
          </div>
          <div className="text-2xl font-bold text-white">{Math.round(totalKcal)}</div>
          <div className="text-[11px] text-zinc-500 mt-0.5">kcal registradas</div>
        </div>

        <div className="bg-surface-900 border border-surface-700/70 rounded-2xl p-3.5">
          <div className="flex items-center gap-1.5 text-zinc-400 text-xs mb-1">
            <Heart className="w-3.5 h-3.5 text-rose-400" />
            <span>FC Média</span>
          </div>
          <div className="text-2xl font-bold text-white">{avgHr ? `${avgHr} bpm` : '--'}</div>
          <div className="text-[11px] text-zinc-500 mt-0.5">Média geral</div>
        </div>
      </div>

      {/* Evolution Rate */}
      {evolutionMetrics.length > 0 && (
        <section className="space-y-2.5">
          <h2 className="text-sm font-semibold text-zinc-200">Taxa de Evolução (Inferência Interna)</h2>
          <div className="grid grid-cols-2 gap-2.5">
            {evolutionMetrics.map((m) => {
              const isGood =
                m.deltaPercent === undefined
                  ? null
                  : m.positiveDirection === 'up'
                    ? m.deltaPercent >= 0
                    : m.deltaPercent <= 0;
              return (
                <div
                  key={m.label}
                  className="bg-surface-900 border border-surface-700/70 rounded-2xl p-3"
                >
                  <div className="text-[11px] text-zinc-400">{m.label}</div>
                  <div className="text-lg font-bold text-white mt-0.5">{m.currentValue}</div>
                  {m.deltaPercent !== undefined ? (
                    <div
                      className={`inline-flex items-center gap-1 text-[11px] font-medium mt-1 ${
                        isGood ? 'text-emerald-400' : 'text-amber-400'
                      }`}
                    >
                      {m.deltaPercent >= 0 ? (
                        <TrendingUp className="w-3 h-3" />
                      ) : (
                        <TrendingDown className="w-3 h-3" />
                      )}
                      <span>
                        {m.deltaPercent >= 0 ? '+' : ''}
                        {m.deltaPercent}% vs. anterior
                      </span>
                    </div>
                  ) : (
                    <div className="text-[11px] text-zinc-500 mt-1">Linha de base</div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Chart 1: Heart Rate & Calories */}
      {chartData.length > 0 && (
        <ChartCard
          title="FC Média & Gasto Calórico"
          subtitle="Toque no gráfico para ver a dica do indicador"
          tipTitle="Como melhorar a eficiência cardíaca"
          tipBody="O objetivo é manter a mesma velocidade ou carga com uma FC média gradualmente menor. Treinos de 30–45 min em zona Aeróbica (65–75% da FC máx) fortalecem o coração e reduzem o esforço percebido."
        >
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 5, right: 5, left: -24, bottom: 0 }}>
                <defs>
                  <linearGradient id="hrGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="kcalGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272f" />
                <XAxis dataKey="date" stroke="#71717a" fontSize={10} />
                <YAxis stroke="#71717a" fontSize={10} />
                <Tooltip
                  content={
                    <IndicatorTooltip improvementTip="Busque manter FC estável na zona aeróbica para queimar mais calorias com menos fadiga." />
                  }
                />
                <Area
                  type="monotone"
                  dataKey="avgHr"
                  name="FC Média (bpm)"
                  stroke="#f43f5e"
                  fill="url(#hrGrad)"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="kcal"
                  name="Calorias (kcal)"
                  stroke="#10b981"
                  fill="url(#kcalGrad)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      )}

      {/* Chart 2: HR Zones Distribution */}
      {hasZoneData && (
        <ChartCard
          title="Distribuição de Zonas de FC (min)"
          subtitle="Tempo acumulado em cada faixa de esforço"
          tipTitle="Como equilibrar suas zonas de FC"
          tipBody="A regra 80/20 funciona muito bem: ~80% do tempo semanal em zonas Leve/Intensiva/Aeróbica para construir base, e ~20% em Anaeróbica/VO2 máx para ganhar velocidade e potência sem overtraining."
        >
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={zonesChartData} margin={{ top: 5, right: 5, left: -24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272f" />
                <XAxis dataKey="zone" stroke="#71717a" fontSize={10} />
                <YAxis stroke="#71717a" fontSize={10} />
                <Tooltip
                  content={
                    <IndicatorTooltip improvementTip="Mantenha a maior parte do volume na zona Aeróbica e use Anaeróbica/VO2 em tiros curtos." />
                  }
                />
                <Bar dataKey="min" name="Minutos" fill="#f59e0b" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      )}

      {/* Chart 3: Speed / Pace */}
      {hasPaceOrSpeed && (
        <ChartCard
          title="Velocidade (km/h) & Pace (min/km)"
          subtitle="Evolução de ritmo em Ciclismo, Esteira e Corrida"
          tipTitle="Como melhorar velocidade e pace"
          tipBody="Evite sair forte demais nos primeiros 10 minutos. Fazer 'negative splits' (segunda metade ligeiramente mais rápida que a primeira) e aumentar a cadência em +5 passos/min na esteira acelera sua evolução."
        >
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 5, right: 5, left: -24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272f" />
                <XAxis dataKey="date" stroke="#71717a" fontSize={10} />
                <YAxis stroke="#71717a" fontSize={10} />
                <Tooltip
                  content={
                    <IndicatorTooltip improvementTip="Velocidade maior ou pace menor com a mesma FC indica ganho real de condicionamento." />
                  }
                />
                <Line
                  type="monotone"
                  dataKey="speed"
                  name="Vel. Média (km/h)"
                  stroke="#3b82f6"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                />
                <Line
                  type="monotone"
                  dataKey="paceMin"
                  name="Pace (min/km)"
                  stroke="#a855f7"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      )}

      {/* Chart 4: Vitality Score & Duration */}
      {chartData.length > 0 && (
        <ChartCard
          title="Vitality Score & Duração (min)"
          subtitle="Carga fisiológica e consistência por sessão"
          tipTitle="Como evoluir no Vitality Score"
          tipBody="O Vitality Score sobe quando você mantém frequência regular (3 a 5x por semana) e aumenta o volume em até 10% por semana. Priorize constância semanal em vez de um único treino exaustivo."
        >
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 5, right: 5, left: -24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272f" />
                <XAxis dataKey="date" stroke="#71717a" fontSize={10} />
                <YAxis stroke="#71717a" fontSize={10} />
                <Tooltip
                  content={
                    <IndicatorTooltip improvementTip="Aumente a duração gradualmente (+5 min por semana) para elevar o Vitality sem lesões." />
                  }
                />
                <Bar dataKey="durationMin" name="Duração (min)" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                <Bar dataKey="vitality" name="Vitality Score" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      )}

      {/* Local Insights */}
      <section className="space-y-2.5">
        <h2 className="text-sm font-semibold text-zinc-200">Insights Internos (Offline)</h2>
        {localInsights.map((ins) => (
          <div
            key={ins.id}
            className="bg-surface-900 border border-surface-700/70 rounded-2xl p-3.5 space-y-1.5"
          >
            <div className="flex items-start gap-2">
              {ins.severity === 'positive' && (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              )}
              {ins.severity === 'warning' && (
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              )}
              {ins.severity === 'info' && (
                <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
              )}
              <div>
                <h3 className="text-xs font-semibold text-white">{ins.title}</h3>
                <p className="text-xs text-zinc-400 mt-0.5 leading-relaxed">{ins.description}</p>
                <p className="text-xs text-emerald-400/90 mt-1.5 font-medium">
                  Dica: {ins.actionTip}
                </p>
              </div>
            </div>
          </div>
        ))}
      </section>

      {/* Directed AI Insights */}
      <section className="bg-gradient-to-br from-emerald-950/40 via-surface-900 to-surface-900 border border-emerald-500/30 rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-400" />
            <h2 className="text-sm font-semibold text-white">Análise Direcionada com IA</h2>
          </div>
          <button
            onClick={handleGenerateAiInsight}
            disabled={aiLoading || filtered.length === 0}
            className="px-3 py-1.5 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-semibold disabled:opacity-50 inline-flex items-center gap-1.5"
          >
            {aiLoading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" /> Analisando...
              </>
            ) : (
              'Gerar Insight'
            )}
          </button>
        </div>

        {aiError && (
          <div className="text-xs text-rose-400 bg-rose-950/40 border border-rose-500/30 rounded-xl p-2.5">
            {aiError}
          </div>
        )}

        {aiReport ? (
          <div className="space-y-2.5 text-xs">
            <div className="font-semibold text-emerald-300 text-sm">{aiReport.headline}</div>
            <p className="text-zinc-300 leading-relaxed">{aiReport.evolutionAssessment}</p>
            <div>
              <div className="font-semibold text-zinc-200 mb-1">Pontos Fortes</div>
              <ul className="list-disc list-inside text-zinc-400 space-y-0.5">
                {aiReport.strengths.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
            <div>
              <div className="font-semibold text-zinc-200 mb-1">Onde Melhorar</div>
              <ul className="list-disc list-inside text-zinc-400 space-y-0.5">
                {aiReport.improvements.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
            <div className="bg-surface-950/70 border border-surface-700 rounded-xl p-2.5">
              <div className="font-semibold text-emerald-400 mb-0.5">Próximo Treino Sugerido</div>
              <p className="text-zinc-300">{aiReport.nextWorkoutPlan}</p>
            </div>
          </div>
        ) : (
          <p className="text-xs text-zinc-400">
            Toque em <strong>Gerar Insight</strong> para a IA (Gemini) analisar seu histórico desta
            modalidade e recomendar ajustes práticos de evolução.
          </p>
        )}
      </section>
    </div>
  );
}
