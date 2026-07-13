import { Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  CriticalAlertEvent,
  DEFAULT_THRESHOLDS,
  FilterVital,
  HISTORY_LEN,
  JUMP_DELTA,
  JUMP_WINDOW_MS,
  PatientSnapshot,
  SortMode,
  VitalKey,
  VitalReading,
  VitalThresholdConfig,
} from '../models/vitals.models';
import { buildSnapshot, filterAndSortPatients, scoreReading } from '../utils/news2';
import { TelemetryService } from './telemetry.service';

@Injectable({ providedIn: 'root' })
export class PatientMonitorService {
  private readonly telemetry = inject(TelemetryService);

  /** Injected / overridable NEWS2 threshold configuration. */
  readonly thresholdsConfig = signal<VitalThresholdConfig[]>(DEFAULT_THRESHOLDS);

  readonly sortMode = signal<SortMode>('risk');
  readonly filterVital = signal<FilterVital>('');
  readonly sparkVital = signal<VitalKey>('hr');

  private readonly histories = signal<Record<string, VitalReading[]>>({});
  private readonly scoreWindows = signal<Record<string, { t: number; score: number }[]>>({});
  private readonly jumpFlags = signal<Record<string, number>>({});

  readonly alerts = signal<CriticalAlertEvent[]>([]);
  readonly criticalAlerts$ = signal<CriticalAlertEvent | null>(null);

  /** Scored patients (unsorted baseline by risk). */
  readonly patients = computed((): PatientSnapshot[] => {
    const cfg = this.thresholdsConfig();
    const histMap = this.histories();
    const jumps = this.jumpFlags();
    const now = Date.now();

    const rows: PatientSnapshot[] = [];
    for (const history of Object.values(histMap)) {
      if (!history.length) continue;
      const id = history[history.length - 1].patientId;
      const snap = buildSnapshot(history, cfg, jumps[id] ?? 0, now);
      if (snap) rows.push(snap);
    }
    rows.sort((a, b) => b.riskRank - a.riskRank || b.news2 - a.news2);
    return rows;
  });

  /** Patients after active sort + failing-vital filter. */
  readonly displayedPatients = computed((): PatientSnapshot[] =>
    filterAndSortPatients(this.patients(), this.sortMode(), this.filterVital()),
  );

  readonly visibleAlertCount = computed(() => this.alerts().length);

  constructor() {
    this.telemetry.vitals$.pipe(takeUntilDestroyed()).subscribe((batch) => {
      this.ingestBatch(batch);
    });
  }

  setThresholds(config: VitalThresholdConfig[]): void {
    this.thresholdsConfig.set(config);
  }

  setSortMode(mode: SortMode): void {
    this.sortMode.set(mode);
  }

  setFilterVital(vital: FilterVital): void {
    this.filterVital.set(vital);
  }

  setSparkVital(vital: VitalKey): void {
    this.sparkVital.set(vital);
  }

  private ingestBatch(batch: VitalReading[]): void {
    const cfg = this.thresholdsConfig();
    const nextHist: Record<string, VitalReading[]> = { ...this.histories() };
    const nextWindows: Record<string, { t: number; score: number }[]> = {
      ...this.scoreWindows(),
    };
    let nextJumps = this.jumpFlags();
    let jumpsDirty = false;
    const now = Date.now();
    const newAlerts: CriticalAlertEvent[] = [];

    for (const reading of batch) {
      const prev = nextHist[reading.patientId];
      const history = prev
        ? [...prev.slice(-(HISTORY_LEN - 1)), reading]
        : [reading];
      nextHist[reading.patientId] = history;

      const { news2 } = scoreReading(reading, cfg);
      const window = [...(nextWindows[reading.patientId] ?? []), { t: now, score: news2 }].filter(
        (s) => now - s.t <= JUMP_WINDOW_MS,
      );
      nextWindows[reading.patientId] = window;

      if (window.length >= 2) {
        const minInWindow = Math.min(...window.map((s) => s.score));
        const delta = news2 - minInWindow;
        if (delta >= JUMP_DELTA) {
          const until = now + 4000;
          const alreadyFlashing = (nextJumps[reading.patientId] ?? 0) > now;
          if (!jumpsDirty) {
            nextJumps = { ...nextJumps };
            jumpsDirty = true;
          }
          nextJumps[reading.patientId] = until;
          if (!alreadyFlashing) {
            const evt: CriticalAlertEvent = {
              patientId: reading.patientId,
              name: reading.name,
              bed: reading.bed,
              previousScore: minInWindow,
              currentScore: news2,
              delta,
              timestamp: now,
            };
            newAlerts.push(evt);
            this.criticalAlerts$.set(evt);
          }
        }
      }
    }

    if (jumpsDirty || Object.keys(nextJumps).length) {
      const cleaned: Record<string, number> = {};
      for (const [id, until] of Object.entries(nextJumps)) {
        if (until > now) cleaned[id] = until;
      }
      if (
        jumpsDirty ||
        Object.keys(cleaned).length !== Object.keys(this.jumpFlags()).length
      ) {
        this.jumpFlags.set(cleaned);
      }
    }

    this.histories.set(nextHist);
    this.scoreWindows.set(nextWindows);

    if (newAlerts.length) {
      this.alerts.update((list) => [...newAlerts, ...list].slice(0, 20));
    }
  }
}
