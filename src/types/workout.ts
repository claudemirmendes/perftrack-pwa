export type WorkoutType = 'cycling' | 'strength' | 'treadmill' | 'running' | 'other';

export interface HeartRateZones {
  lightSeconds: number;
  intensiveSeconds: number;
  aerobicSeconds: number;
  anaerobicSeconds: number;
  vo2MaxSeconds: number;
}

export interface KmSplit {
  km: number;
  speedKmh?: number;
  paceSecondsPerKm?: number;
}

export interface Workout {
  id: string;
  type: WorkoutType;
  title: string;
  date: string; // ISO string
  durationSeconds: number;
  distanceKm?: number;
  activeKcal?: number;
  totalKcal?: number;
  avgHr?: number;
  maxHr?: number;
  hrZones?: HeartRateZones;
  avgSpeedKmh?: number;
  maxSpeedKmh?: number;
  avgPaceSecondsPerKm?: number;
  maxPaceSecondsPerKm?: number;
  steps?: number;
  avgCadence?: number;
  maxCadence?: number;
  avgStrideCm?: number;
  maxStrideCm?: number;
  vitalityScore?: number;
  splits?: KmSplit[];
  sourceDevice?: string;
  notes?: string;
  aiSummary?: string;
  createdAt: string;
}

export interface AppSettings {
  openaiApiKey: string;
  googleClientId: string;
  googleDocId: string;
  lastGoogleSyncAt?: string;
}

export interface EvolutionMetric {
  label: string;
  currentValue: string;
  previousValue?: string;
  deltaPercent?: number;
  trend: 'up' | 'down' | 'neutral';
  positiveDirection: 'up' | 'down';
}

export interface LocalInsight {
  id: string;
  severity: 'positive' | 'warning' | 'info';
  title: string;
  description: string;
  actionTip: string;
}

export interface AiInsightReport {
  generatedAt: string;
  modality: WorkoutType | 'all';
  headline: string;
  evolutionAssessment: string;
  strengths: string[];
  improvements: string[];
  nextWorkoutPlan: string;
}

export const WORKOUT_TYPE_META: Record<
  WorkoutType,
  { label: string; shortLabel: string; color: string; bgClass: string; borderClass: string }
> = {
  cycling: {
    label: 'Ciclismo Outdoor',
    shortLabel: 'Ciclismo',
    color: '#10b981',
    bgClass: 'bg-emerald-500/15 text-emerald-400',
    borderClass: 'border-emerald-500/30'
  },
  strength: {
    label: 'Musculação / Força',
    shortLabel: 'Força',
    color: '#f59e0b',
    bgClass: 'bg-amber-500/15 text-amber-400',
    borderClass: 'border-amber-500/30'
  },
  treadmill: {
    label: 'Esteira',
    shortLabel: 'Esteira',
    color: '#3b82f6',
    bgClass: 'bg-blue-500/15 text-blue-400',
    borderClass: 'border-blue-500/30'
  },
  running: {
    label: 'Corrida Outdoor',
    shortLabel: 'Corrida',
    color: '#ec4899',
    bgClass: 'bg-pink-500/15 text-pink-400',
    borderClass: 'border-pink-500/30'
  },
  other: {
    label: 'Outro Treino',
    shortLabel: 'Outro',
    color: '#a855f7',
    bgClass: 'bg-purple-500/15 text-purple-400',
    borderClass: 'border-purple-500/30'
  }
};
