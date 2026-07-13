import {
  ConsciousnessLevel,
  ParameterScore,
  PatientSnapshot,
  RiskLevel,
  ScoreBand,
  SortMode,
  FilterVital,
  VitalKey,
  VitalReading,
  VitalThresholdConfig,
} from '../models/vitals.models';

const CONSCIOUSNESS_RANK: Record<ConsciousnessLevel, number> = {
  A: 0,
  C: 1,
  V: 2,
  P: 3,
  U: 4,
};

const RISK_RANK: Record<RiskLevel, number> = {
  red: 3,
  amber: 2,
  yellow: 1,
  green: 0,
};

const EMPTY_SCORES: Record<VitalKey, number> = {
  rr: 0,
  spo2: 0,
  temp: 0,
  sbp: 0,
  hr: 0,
  consciousness: 0,
};

export function scoreNumeric(value: number, bands: ScoreBand[]): number {
  for (const band of bands) {
    if (value >= band.min && value < band.max) {
      return band.score;
    }
  }
  return 0;
}

export function scoreParameter(
  reading: VitalReading,
  cfg: VitalThresholdConfig,
): ParameterScore {
  if (cfg.key === 'consciousness') {
    const level = reading.consciousness;
    const score = cfg.consciousnessScores?.[level] ?? 0;
    return { key: cfg.key, label: cfg.label, value: level, score };
  }
  const value = reading[cfg.key] as number;
  return {
    key: cfg.key,
    label: cfg.label,
    value,
    score: scoreNumeric(value, cfg.bands ?? []),
  };
}

export function scoreReading(
  reading: VitalReading,
  cfg: readonly VitalThresholdConfig[],
): { parameters: ParameterScore[]; scores: Record<VitalKey, number>; news2: number } {
  const parameters = cfg.map((c) => scoreParameter(reading, c));
  const scores = { ...EMPTY_SCORES };
  let news2 = 0;
  for (const p of parameters) {
    scores[p.key] = p.score;
    news2 += p.score;
  }
  return { parameters, scores, news2 };
}

export function riskFromNews2(score: number): RiskLevel {
  if (score <= 0) return 'green';
  if (score <= 4) return 'yellow';
  if (score <= 6) return 'amber';
  return 'red';
}

export function buildSnapshot(
  history: readonly VitalReading[],
  cfg: readonly VitalThresholdConfig[],
  jumpUntil: number,
  now: number,
): PatientSnapshot | null {
  if (history.length === 0) return null;
  const latest = history[history.length - 1];
  const { parameters, scores, news2 } = scoreReading(latest, cfg);
  const worst = parameters.reduce((a, b) => (b.score > a.score ? b : a));
  const risk = riskFromNews2(news2);

  return {
    patientId: latest.patientId,
    name: latest.name,
    bed: latest.bed,
    latest,
    history,
    parameters,
    scores,
    news2,
    risk,
    riskRank: RISK_RANK[risk],
    worstVital: worst.key,
    jumpAlert: jumpUntil > now,
  };
}

export function sparklinePolyline(
  history: readonly VitalReading[],
  vital: VitalKey,
  width = 120,
  height = 28,
): string {
  if (history.length === 0) return '';

  const values = history.map((h) =>
    vital === 'consciousness'
      ? CONSCIOUSNESS_RANK[h.consciousness]
      : (h[vital] as number),
  );
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;

  return values
    .map((v, i) => {
      const x = history.length === 1 ? width / 2 : (i / (history.length - 1)) * width;
      const y = height - ((v - min) / span) * (height - 2) - 1;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
}

export function filterAndSortPatients(
  patients: readonly PatientSnapshot[],
  sort: SortMode,
  filter: FilterVital,
): PatientSnapshot[] {
  let rows = patients as PatientSnapshot[];

  if (filter) {
    rows = rows.filter((p) => (p.scores[filter] ?? 0) > 0);
  }

  const copy = rows.slice();
  if (sort === 'risk') {
    copy.sort((a, b) => b.riskRank - a.riskRank || b.news2 - a.news2);
  } else if (sort === 'news2') {
    copy.sort((a, b) => b.news2 - a.news2);
  } else {
    copy.sort((a, b) => {
      const sa = a.scores[sort] ?? 0;
      const sb = b.scores[sort] ?? 0;
      // Primary: parameter NEWS2 contribution; tie-break by raw vital magnitude for stability.
      if (sb !== sa) return sb - sa;
      if (sort === 'consciousness') {
        return (
          CONSCIOUSNESS_RANK[b.latest.consciousness] -
          CONSCIOUSNESS_RANK[a.latest.consciousness]
        );
      }
      return (b.latest[sort] as number) - (a.latest[sort] as number);
    });
  }
  return copy;
}
