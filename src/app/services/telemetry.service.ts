import { Injectable } from '@angular/core';
import { Observable, interval, map, shareReplay } from 'rxjs';
import {
  ConsciousnessLevel,
  TELEMETRY_INTERVAL_MS,
  VitalReading,
} from '../models/vitals.models';

interface PatientSimState {
  patientId: string;
  name: string;
  bed: string;
  rr: number;
  spo2: number;
  temp: number;
  sbp: number;
  hr: number;
  consciousness: ConsciousnessLevel;
  instability: number;
  rng: () => number;
}

function mulberry32(seed: number): () => number {
  return () => {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(n: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, n));
}

function walk(
  current: number,
  step: number,
  lo: number,
  hi: number,
  rng: () => number,
): number {
  return clamp(current + (rng() * 2 - 1) * step, lo, hi);
}

@Injectable({ providedIn: 'root' })
export class TelemetryService {
  private readonly patients: PatientSimState[] = [
    this.seed('P-1001', 'Rivera, M.', 'ICU-01', 0.15, 101),
    this.seed('P-1002', 'Chen, L.', 'ICU-02', 0.35, 202),
    this.seed('P-1003', 'Okonkwo, A.', 'ICU-03', 0.55, 303),
    this.seed('P-1004', 'Patel, S.', 'ICU-04', 0.2, 404),
    this.seed('P-1005', 'Nguyen, T.', 'ICU-05', 0.7, 505),
    this.seed('P-1006', 'Anders, K.', 'ICU-06', 0.25, 606),
    this.seed('P-1007', 'Hassan, R.', 'ICU-07', 0.85, 707),
    this.seed('P-1008', 'Brooks, J.', 'ICU-08', 0.4, 808),
  ];

  /** Shared multi-patient vitals batch every 500ms. */
  readonly vitals$: Observable<VitalReading[]> = interval(TELEMETRY_INTERVAL_MS).pipe(
    map(() => this.patients.map((p) => this.tick(p))),
    shareReplay({ bufferSize: 1, refCount: true }),
  );

  private seed(
    patientId: string,
    name: string,
    bed: string,
    instability: number,
    seed: number,
  ): PatientSimState {
    const rng = mulberry32(seed);
    return {
      patientId,
      name,
      bed,
      instability,
      rng,
      rr: 14 + rng() * 6,
      spo2: 96 + rng() * 3,
      temp: 36.6 + rng() * 0.6,
      sbp: 118 + rng() * 20,
      hr: 72 + rng() * 20,
      consciousness: 'A',
    };
  }

  private tick(p: PatientSimState): VitalReading {
    const bias = p.instability;
    const rng = p.rng;
    const spike = rng() < bias * 0.08;

    p.rr = walk(p.rr, 0.8 + bias * 1.5, 6, 38, rng);
    p.spo2 = walk(p.spo2, 0.4 + bias * 0.9, 82, 100, rng);
    p.temp = walk(p.temp, 0.05 + bias * 0.08, 34.5, 40.5, rng);
    p.sbp = walk(p.sbp, 3 + bias * 6, 70, 230, rng);
    p.hr = walk(p.hr, 2 + bias * 5, 35, 170, rng);

    if (spike) {
      p.rr = clamp(p.rr + 6 + rng() * 8, 6, 38);
      p.spo2 = clamp(p.spo2 - 4 - rng() * 6, 82, 100);
      p.hr = clamp(p.hr + 15 + rng() * 25, 35, 170);
      p.sbp = clamp(p.sbp - 15 - rng() * 20, 70, 230);
      if (rng() < 0.35) {
        p.consciousness = (['C', 'V', 'P', 'U'] as ConsciousnessLevel[])[
          Math.floor(rng() * 4)
        ];
      }
    } else if (rng() < 0.02 + bias * 0.03) {
      p.consciousness = rng() < 0.7 ? 'A' : 'C';
    } else if (p.consciousness !== 'A' && rng() < 0.15) {
      p.consciousness = 'A';
    }

    if (bias < 0.3) {
      p.spo2 = clamp(p.spo2 + 0.05, 82, 100);
      p.hr = clamp(p.hr + (72 - p.hr) * 0.02, 35, 170);
    }

    return {
      patientId: p.patientId,
      name: p.name,
      bed: p.bed,
      timestamp: Date.now(),
      rr: Math.round(p.rr * 10) / 10,
      spo2: Math.round(p.spo2 * 10) / 10,
      temp: Math.round(p.temp * 10) / 10,
      sbp: Math.round(p.sbp),
      hr: Math.round(p.hr),
      consciousness: p.consciousness,
    };
  }
}
