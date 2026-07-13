export type VitalKey =
  | 'rr'
  | 'spo2'
  | 'temp'
  | 'sbp'
  | 'hr'
  | 'consciousness';

export type ConsciousnessLevel = 'A' | 'C' | 'V' | 'P' | 'U';

export interface ScoreBand {
  /** Inclusive lower bound; use -Infinity for open low end. */
  min: number;
  /** Exclusive upper bound; use Infinity for open high end. */
  max: number;
  score: number;
}

export interface VitalThresholdConfig {
  key: VitalKey;
  label: string;
  bands?: ScoreBand[];
  consciousnessScores?: Record<ConsciousnessLevel, number>;
  sparklineDefault?: boolean;
}

export interface VitalReading {
  patientId: string;
  name: string;
  bed: string;
  timestamp: number;
  rr: number;
  spo2: number;
  temp: number;
  sbp: number;
  hr: number;
  consciousness: ConsciousnessLevel;
}

export interface ParameterScore {
  key: VitalKey;
  label: string;
  value: number | ConsciousnessLevel;
  score: number;
}

export type RiskLevel = 'green' | 'yellow' | 'amber' | 'red';

export interface PatientSnapshot {
  patientId: string;
  name: string;
  bed: string;
  latest: VitalReading;
  history: readonly VitalReading[];
  parameters: ParameterScore[];
  /** O(1) lookup of NEWS2 parameter scores. */
  scores: Record<VitalKey, number>;
  news2: number;
  risk: RiskLevel;
  riskRank: number;
  worstVital: VitalKey;
  jumpAlert: boolean;
}

export interface CriticalAlertEvent {
  patientId: string;
  name: string;
  bed: string;
  previousScore: number;
  currentScore: number;
  delta: number;
  timestamp: number;
}

export type SortMode = 'risk' | 'news2' | VitalKey;
export type FilterVital = '' | VitalKey;

export const DEFAULT_THRESHOLDS: VitalThresholdConfig[] = [
  {
    key: 'rr',
    label: 'Respiration Rate',
    bands: [
      { min: -Infinity, max: 9, score: 3 },
      { min: 9, max: 12, score: 1 },
      { min: 12, max: 21, score: 0 },
      { min: 21, max: 25, score: 2 },
      { min: 25, max: Infinity, score: 3 },
    ],
  },
  {
    key: 'spo2',
    label: 'SpO₂',
    bands: [
      { min: -Infinity, max: 92, score: 3 },
      { min: 92, max: 94, score: 2 },
      { min: 94, max: 96, score: 1 },
      { min: 96, max: Infinity, score: 0 },
    ],
  },
  {
    key: 'temp',
    label: 'Temperature',
    bands: [
      { min: -Infinity, max: 35.1, score: 3 },
      { min: 35.1, max: 36.1, score: 1 },
      { min: 36.1, max: 38.1, score: 0 },
      { min: 38.1, max: 39.1, score: 1 },
      { min: 39.1, max: Infinity, score: 2 },
    ],
  },
  {
    key: 'sbp',
    label: 'Systolic BP',
    bands: [
      { min: -Infinity, max: 91, score: 3 },
      { min: 91, max: 101, score: 2 },
      { min: 101, max: 111, score: 1 },
      { min: 111, max: 220, score: 0 },
      { min: 220, max: Infinity, score: 3 },
    ],
  },
  {
    key: 'hr',
    label: 'Heart Rate',
    sparklineDefault: true,
    bands: [
      { min: -Infinity, max: 41, score: 3 },
      { min: 41, max: 51, score: 1 },
      { min: 51, max: 91, score: 0 },
      { min: 91, max: 111, score: 1 },
      { min: 111, max: 131, score: 2 },
      { min: 131, max: Infinity, score: 3 },
    ],
  },
  {
    key: 'consciousness',
    label: 'Consciousness',
    consciousnessScores: { A: 0, C: 3, V: 3, P: 3, U: 3 },
  },
];

export const HISTORY_LEN = 30;
export const JUMP_WINDOW_MS = 10_000;
export const JUMP_DELTA = 3;
export const TELEMETRY_INTERVAL_MS = 500;
