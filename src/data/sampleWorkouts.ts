import { Workout } from '../types/workout';

export const SAMPLE_WORKOUTS: Workout[] = [
  {
    id: 'sample-treadmill-2026-05-17',
    type: 'treadmill',
    title: 'Esteira — Mi Fitness',
    date: '2026-05-17T15:39:46.000Z',
    durationSeconds: 43 * 60 + 19,
    distanceKm: 4.01,
    activeKcal: 448,
    totalKcal: 524,
    avgHr: 142,
    maxHr: 175,
    avgPaceSecondsPerKm: 10 * 60 + 48,
    maxPaceSecondsPerKm: 7 * 60 + 11,
    steps: 5082,
    avgCadence: 117,
    maxCadence: 160,
    avgStrideCm: 76,
    maxStrideCm: 88,
    vitalityScore: 16,
    hrZones: {
      lightSeconds: 26,
      intensiveSeconds: 7 * 60 + 43,
      aerobicSeconds: 22 * 60 + 33,
      anaerobicSeconds: 10 * 60 + 43,
      vo2MaxSeconds: 1 * 60 + 6
    },
    sourceDevice: 'Redmi Watch 5 Lite',
    notes: 'Importado do print real do Mi Fitness (Esteira).',
    createdAt: '2026-05-17T16:30:00.000Z'
  },
  {
    id: 'sample-cycling-2026-10-08',
    type: 'cycling',
    title: 'Ciclismo Outdoor — Fortaleza',
    date: '2026-10-08T11:29:21.000Z',
    durationSeconds: 40 * 60 + 48,
    distanceKm: 9.37,
    activeKcal: 161,
    totalKcal: 185,
    avgHr: 143,
    maxHr: 180,
    avgSpeedKmh: 13.8,
    maxSpeedKmh: 30,
    vitalityScore: 22,
    hrZones: {
      lightSeconds: 4 * 60 + 23,
      intensiveSeconds: 3 * 60 + 27,
      aerobicSeconds: 16 * 60 + 43,
      anaerobicSeconds: 15 * 60 + 31,
      vo2MaxSeconds: 1 * 60 + 20
    },
    sourceDevice: 'Redmi Watch 5 Lite',
    notes: 'Importado do print real do Mi Fitness (Outdoor cycling).',
    createdAt: '2026-10-08T12:15:00.000Z'
  },
  {
    id: 'sample-strength-2026-10-23',
    type: 'strength',
    title: 'Musculação / Força',
    date: '2026-10-23T19:13:32.000Z',
    durationSeconds: 55 * 60 + 56,
    activeKcal: 350,
    totalKcal: 449,
    avgHr: 110,
    maxHr: 145,
    vitalityScore: 5,
    hrZones: {
      lightSeconds: 30 * 60 + 40,
      intensiveSeconds: 17 * 60 + 40,
      aerobicSeconds: 3 * 60 + 54,
      anaerobicSeconds: 0,
      vo2MaxSeconds: 0
    },
    sourceDevice: 'Redmi Watch 5 Lite',
    notes: 'Importado do print real do Mi Fitness (Strength).',
    createdAt: '2026-10-23T20:15:00.000Z'
  }
];
