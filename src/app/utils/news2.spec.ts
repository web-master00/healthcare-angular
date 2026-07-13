import {
  FilterVital,
  PatientSnapshot,
  SortMode,
  VitalKey,
  VitalReading,
  VitalThresholdConfig,
} from '../models/vitals.models';
import { filterAndSortPatients, scoreReading } from './news2';

function reading(
  overrides: Partial<VitalReading> & Pick<VitalReading, 'patientId' | 'name'>,
): VitalReading {
  return {
    bed: 'ICU-01',
    timestamp: Date.now(),
    rr: 16,
    spo2: 98,
    temp: 36.8,
    sbp: 120,
    hr: 75,
    consciousness: 'A',
    ...overrides,
  };
}

const cfg: VitalThresholdConfig[] = [
  {
    key: 'rr',
    label: 'RR',
    bands: [
      { min: -Infinity, max: 12, score: 1 },
      { min: 12, max: 21, score: 0 },
      { min: 21, max: Infinity, score: 2 },
    ],
  },
  {
    key: 'spo2',
    label: 'SpO2',
    bands: [
      { min: -Infinity, max: 96, score: 1 },
      { min: 96, max: Infinity, score: 0 },
    ],
  },
  {
    key: 'temp',
    label: 'Temp',
    bands: [
      { min: -Infinity, max: 38.1, score: 0 },
      { min: 38.1, max: Infinity, score: 1 },
    ],
  },
  {
    key: 'sbp',
    label: 'SBP',
    bands: [
      { min: -Infinity, max: 111, score: 1 },
      { min: 111, max: Infinity, score: 0 },
    ],
  },
  {
    key: 'hr',
    label: 'HR',
    bands: [
      { min: -Infinity, max: 91, score: 0 },
      { min: 91, max: Infinity, score: 1 },
    ],
  },
  {
    key: 'consciousness',
    label: 'ACVPU',
    consciousnessScores: { A: 0, C: 3, V: 3, P: 3, U: 3 },
  },
];

function snap(r: VitalReading): PatientSnapshot {
  const { parameters, scores, news2 } = scoreReading(r, cfg);
  const risk = news2 >= 7 ? 'red' : news2 >= 5 ? 'amber' : news2 >= 1 ? 'yellow' : 'green';
  const riskRank = risk === 'red' ? 3 : risk === 'amber' ? 2 : risk === 'yellow' ? 1 : 0;
  const worst = parameters.reduce((a, b) => (b.score > a.score ? b : a));
  return {
    patientId: r.patientId,
    name: r.name,
    bed: r.bed,
    latest: r,
    history: [r],
    parameters,
    scores,
    news2,
    risk,
    riskRank,
    worstVital: worst.key,
    jumpAlert: false,
  };
}

describe('filterAndSortPatients', () => {
  const patients = [
    snap(reading({ patientId: 'a', name: 'A', rr: 16, hr: 70, spo2: 98 })), // green
    snap(reading({ patientId: 'b', name: 'B', rr: 24, hr: 70, spo2: 98 })), // rr failing
    snap(reading({ patientId: 'c', name: 'C', rr: 16, hr: 110, spo2: 94 })), // hr+spo2 failing
  ];

  it('returns all patients when filter is empty', () => {
    const result = filterAndSortPatients(patients, 'risk', '');
    expect(result.length).toBe(3);
  });

  it('filters by failing RR score', () => {
    const result = filterAndSortPatients(patients, 'risk', 'rr');
    expect(result.map((p) => p.patientId)).toEqual(['b']);
  });

  it('filters by failing HR score', () => {
    const result = filterAndSortPatients(patients, 'risk', 'hr');
    expect(result.map((p) => p.patientId)).toEqual(['c']);
  });

  it('filters by failing SpO2 score', () => {
    const result = filterAndSortPatients(patients, 'risk', 'spo2');
    expect(result.map((p) => p.patientId)).toEqual(['c']);
  });

  it('sorts by NEWS2 descending', () => {
    const result = filterAndSortPatients(patients, 'news2', '');
    expect(result[0].news2).toBeGreaterThanOrEqual(result[1].news2);
    expect(result[1].news2).toBeGreaterThanOrEqual(result[2].news2);
  });

  it('sorts by specific vital score', () => {
    const result = filterAndSortPatients(patients, 'rr' as SortMode, '');
    expect(result[0].patientId).toBe('b');
  });

  it('applies filter and sort together', () => {
    const result = filterAndSortPatients(patients, 'hr', 'spo2');
    expect(result.map((p) => p.patientId)).toEqual(['c']);
  });

  it('handles unknown filter vital key as no-op only when empty', () => {
    const result = filterAndSortPatients(patients, 'risk', '' as FilterVital);
    expect(result.length).toBe(3);
  });
});

describe('scoreReading', () => {
  it('scores elevated HR', () => {
    const { scores, news2 } = scoreReading(
      reading({ patientId: 'x', name: 'X', hr: 120 }),
      cfg,
    );
    expect(scores.hr).toBe(1);
    expect(news2).toBeGreaterThan(0);
  });
});
