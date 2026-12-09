import { EvolutionMetric, LocalInsight, Workout, WorkoutType } from '../types/workout';

export function formatDuration(seconds: number): string {
  if (!seconds || seconds <= 0) return '00:00';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0) {
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function formatPace(secondsPerKm?: number): string {
  if (!secondsPerKm || secondsPerKm <= 0) return '--';
  const m = Math.floor(secondsPerKm / 60);
  const s = Math.round(secondsPerKm % 60);
  return `${m}'${String(s).padStart(2, '0')}"`;
}

export function formatDateShort(iso: string): string {
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: 'short',
      year: '2-digit'
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

function calcDeltaPercent(current: number, previous: number): number | undefined {
  if (!previous || previous === 0) return undefined;
  return Number((((current - previous) / previous) * 100).toFixed(1));
}

function avg(nums: number[]): number {
  if (nums.length === 0) return 0;
  return nums.reduce((a, b) => a + b, 0) / nums.length;
}

export function computeEvolutionMetrics(
  workouts: Workout[],
  modality: WorkoutType | 'all'
): EvolutionMetric[] {
  const filtered = (modality === 'all' ? workouts : workouts.filter((w) => w.type === modality))
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date));

  if (filtered.length === 0) return [];

  const splitIndex = Math.max(1, Math.floor(filtered.length / 2));
  const previousGroup = filtered.length > 1 ? filtered.slice(0, splitIndex) : [];
  const recentGroup = filtered.length > 1 ? filtered.slice(splitIndex) : filtered;

  const metrics: EvolutionMetric[] = [];

  // Duration
  const curDur = avg(recentGroup.map((w) => w.durationSeconds));
  const prevDur = previousGroup.length ? avg(previousGroup.map((w) => w.durationSeconds)) : 0;
  const durDelta = prevDur ? calcDeltaPercent(curDur, prevDur) : undefined;
  metrics.push({
    label: 'Duração Média',
    currentValue: formatDuration(curDur),
    previousValue: prevDur ? formatDuration(prevDur) : undefined,
    deltaPercent: durDelta,
    trend: durDelta === undefined ? 'neutral' : durDelta > 0 ? 'up' : durDelta < 0 ? 'down' : 'neutral',
    positiveDirection: 'up'
  });

  // Modality-specific primary metric
  if (modality === 'cycling') {
    const curSpd = avg(recentGroup.map((w) => w.avgSpeedKmh || 0).filter(Boolean));
    const prevSpd = avg(previousGroup.map((w) => w.avgSpeedKmh || 0).filter(Boolean));
    const spdDelta = prevSpd ? calcDeltaPercent(curSpd, prevSpd) : undefined;
    if (curSpd > 0) {
      metrics.push({
        label: 'Velocidade Média',
        currentValue: `${curSpd.toFixed(1)} km/h`,
        previousValue: prevSpd ? `${prevSpd.toFixed(1)} km/h` : undefined,
        deltaPercent: spdDelta,
        trend: spdDelta === undefined ? 'neutral' : spdDelta > 0 ? 'up' : spdDelta < 0 ? 'down' : 'neutral',
        positiveDirection: 'up'
      });
    }
  } else if (modality === 'treadmill' || modality === 'running') {
    const curPace = avg(recentGroup.map((w) => w.avgPaceSecondsPerKm || 0).filter(Boolean));
    const prevPace = avg(previousGroup.map((w) => w.avgPaceSecondsPerKm || 0).filter(Boolean));
    const paceDelta = prevPace ? calcDeltaPercent(curPace, prevPace) : undefined;
    if (curPace > 0) {
      metrics.push({
        label: 'Pace Médio',
        currentValue: `${formatPace(curPace)} /km`,
        previousValue: prevPace ? `${formatPace(prevPace)} /km` : undefined,
        deltaPercent: paceDelta,
        trend: paceDelta === undefined ? 'neutral' : paceDelta < 0 ? 'down' : paceDelta > 0 ? 'up' : 'neutral',
        positiveDirection: 'down'
      });
    }
  }

  // Avg HR
  const curHr = avg(recentGroup.map((w) => w.avgHr || 0).filter(Boolean));
  const prevHr = avg(previousGroup.map((w) => w.avgHr || 0).filter(Boolean));
  const hrDelta = prevHr ? calcDeltaPercent(curHr, prevHr) : undefined;
  if (curHr > 0) {
    metrics.push({
      label: 'FC Média',
      currentValue: `${Math.round(curHr)} bpm`,
      previousValue: prevHr ? `${Math.round(prevHr)} bpm` : undefined,
      deltaPercent: hrDelta,
      trend: hrDelta === undefined ? 'neutral' : hrDelta > 0 ? 'up' : hrDelta < 0 ? 'down' : 'neutral',
      positiveDirection: 'down'
    });
  }

  // Calories
  const curKcal = avg(recentGroup.map((w) => w.activeKcal || w.totalKcal || 0).filter(Boolean));
  const prevKcal = avg(previousGroup.map((w) => w.activeKcal || w.totalKcal || 0).filter(Boolean));
  const kcalDelta = prevKcal ? calcDeltaPercent(curKcal, prevKcal) : undefined;
  if (curKcal > 0) {
    metrics.push({
      label: 'Calorias Ativas',
      currentValue: `${Math.round(curKcal)} kcal`,
      previousValue: prevKcal ? `${Math.round(prevKcal)} kcal` : undefined,
      deltaPercent: kcalDelta,
      trend: kcalDelta === undefined ? 'neutral' : kcalDelta > 0 ? 'up' : kcalDelta < 0 ? 'down' : 'neutral',
      positiveDirection: 'up'
    });
  }

  // Vitality
  const curVit = avg(recentGroup.map((w) => w.vitalityScore || 0).filter(Boolean));
  const prevVit = avg(previousGroup.map((w) => w.vitalityScore || 0).filter(Boolean));
  const vitDelta = prevVit ? calcDeltaPercent(curVit, prevVit) : undefined;
  if (curVit > 0) {
    metrics.push({
      label: 'Vitality Score',
      currentValue: `+${curVit.toFixed(0)}`,
      previousValue: prevVit ? `+${prevVit.toFixed(0)}` : undefined,
      deltaPercent: vitDelta,
      trend: vitDelta === undefined ? 'neutral' : vitDelta > 0 ? 'up' : vitDelta < 0 ? 'down' : 'neutral',
      positiveDirection: 'up'
    });
  }

  return metrics;
}

export function generateLocalInsights(
  workouts: Workout[],
  modality: WorkoutType | 'all'
): LocalInsight[] {
  const filtered = (modality === 'all' ? workouts : workouts.filter((w) => w.type === modality))
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date));

  if (filtered.length === 0) {
    return [
      {
        id: 'empty',
        severity: 'info',
        title: 'Importe seu primeiro treino',
        description: 'Envie um print (.jpg) ou PDF do Mi Fitness para começar a medir sua evolução.',
        actionTip: 'Toque na aba Importar abaixo e selecione um print do seu relógio.'
      }
    ];
  }

  const insights: LocalInsight[] = [];
  const latest = filtered[0];

  // 1. HR Zone analysis on latest workout
  if (latest.hrZones) {
    const z = latest.hrZones;
    const totalZoneTime =
      z.lightSeconds + z.intensiveSeconds + z.aerobicSeconds + z.anaerobicSeconds + z.vo2MaxSeconds;

    if (totalZoneTime > 0) {
      const highIntensityPct = Math.round(((z.anaerobicSeconds + z.vo2MaxSeconds) / totalZoneTime) * 100);
      const aerobicPct = Math.round((z.aerobicSeconds / totalZoneTime) * 100);
      const lightPct = Math.round((z.lightSeconds / totalZoneTime) * 100);

      if (highIntensityPct >= 35) {
        insights.push({
          id: 'hr-high-intensity',
          severity: 'warning',
          title: `Alta carga anaeróbica (${highIntensityPct}%)`,
          description: `No último treino (${latest.title}), ${highIntensityPct}% do tempo foi em zona Anaeróbica/VO2 máx.`,
          actionTip: 'Intercale com sessões em zona Aeróbica (60–75% da FC máx) para construir base e evitar fadiga.'
        });
      } else if (aerobicPct >= 45) {
        insights.push({
          id: 'hr-aerobic-sweetspot',
          severity: 'positive',
          title: `Excelente base aeróbica (${aerobicPct}%)`,
          description: `Você manteve ${aerobicPct}% do último treino na zona Aeróbica — ideal para ganho de resistência e queima eficiente.`,
          actionTip: 'Mantenha essa consistência e adicione 1 bloco curto de ritmo mais forte por semana.'
        });
      } else if (latest.type === 'strength' && lightPct >= 50) {
        insights.push({
          id: 'strength-hr-profile',
          severity: 'info',
          title: 'Perfil típico de treino de força',
          description: `${lightPct}% em zona Leve com picos de ${latest.maxHr || '--'} bpm indica intervalos de descanso adequados entre séries.`,
          actionTip: 'Para evoluir na musculação, foque em progressão de carga ou redução gradual do descanso.'
        });
      }
    }
  }

  // 2. Modality-specific internal inferences
  if (latest.type === 'treadmill' && latest.avgCadence) {
    if (latest.avgCadence < 150) {
      insights.push({
        id: 'treadmill-cadence',
        severity: 'info',
        title: `Cadência média de ${latest.avgCadence} spm na esteira`,
        description: `Sua cadência média foi ${latest.avgCadence} passos/min (máx ${latest.maxCadence || '--'}) com passada de ${latest.avgStrideCm || '--'} cm.`,
        actionTip: 'Para reduzir impacto e melhorar o pace, tente aumentar gradualmente a cadência em +5 a +10 passos/min nos trechos de corrida.'
      });
    } else {
      insights.push({
        id: 'treadmill-cadence-good',
        severity: 'positive',
        title: `Boa cadência na esteira (${latest.avgCadence} spm)`,
        description: 'Passadas mais rápidas e curtas reduzem o impacto articular e melhoram a economia de corrida.',
        actionTip: 'Experimente manter essa cadência aumentando 0,5 km/h na velocidade nos últimos 10 minutos.'
      });
    }
  }

  if (latest.type === 'cycling' && latest.avgSpeedKmh && latest.maxSpeedKmh) {
    const ratio = latest.maxSpeedKmh / latest.avgSpeedKmh;
    if (ratio >= 2) {
      insights.push({
        id: 'cycling-pacing',
        severity: 'info',
        title: 'Grande variação entre velocidade média e máxima',
        description: `Média de ${latest.avgSpeedKmh} km/h vs. pico de ${latest.maxSpeedKmh} km/h — típico de trajeto urbano com semáforos ou arranques fortes.`,
        actionTip: 'Para subir a velocidade média, busque manter cadência constante nos trechos planos sem queimar energia nos primeiros km.'
      });
    }
  }

  // 3. History comparison if >= 2 workouts
  if (filtered.length >= 2) {
    const prev = filtered[1];
    if (latest.type === prev.type) {
      if (latest.avgSpeedKmh && prev.avgSpeedKmh) {
        const diff = calcDeltaPercent(latest.avgSpeedKmh, prev.avgSpeedKmh);
        if (diff !== undefined) {
          insights.push({
            id: 'speed-evolution',
            severity: diff >= 0 ? 'positive' : 'warning',
            title: `Velocidade ${diff >= 0 ? '+' : ''}${diff}% vs. treino anterior`,
            description: `Passou de ${prev.avgSpeedKmh} km/h para ${latest.avgSpeedKmh} km/h.`,
            actionTip: diff >= 0 ? 'Evolução positiva! Consolide esse ritmo antes de aumentar a distância.' : 'Oscilações são normais; avalie sono, hidratação e vento/terreno.'
          });
        }
      }
      if (latest.avgPaceSecondsPerKm && prev.avgPaceSecondsPerKm) {
        const diff = calcDeltaPercent(latest.avgPaceSecondsPerKm, prev.avgPaceSecondsPerKm);
        if (diff !== undefined) {
          const improved = diff < 0;
          insights.push({
            id: 'pace-evolution',
            severity: improved ? 'positive' : 'warning',
            title: `Pace ${improved ? 'mais rápido' : 'mais lento'} (${Math.abs(diff)}%)`,
            description: `Passou de ${formatPace(prev.avgPaceSecondsPerKm)}/km para ${formatPace(latest.avgPaceSecondsPerKm)}/km.`,
            actionTip: improved ? 'Ótimo ganho de ritmo! Mantenha o aquecimento de 5 min no início.' : 'Foque em manter um pace constante nos primeiros 2 km.'
          });
        }
      }
    }
  } else {
    insights.push({
      id: 'need-more-data',
      severity: 'info',
      title: 'Adicione mais treinos desta modalidade',
      description: 'Com 2 ou mais treinos do mesmo tipo, o motor interno calcula automaticamente sua taxa de evolução percentual e recordes pessoais.',
      actionTip: 'Importe o próximo print do Mi Fitness assim que finalizar seu treino.'
    });
  }

  return insights;
}
