/**
 * # ICU Patient Vitals Monitoring & Deterioration Predictor
 *
 * ## What it is
 * A reactive state engine that translates time-series multi-variant sensor data into
 * deterministic clinical scores using RxJS and Angular Signals. Telemetry pumps distinct
 * per-patient vitals every 500ms; PatientMonitorService maps those streams into
 * signal-backed histories, computes national NEWS2 scores via `computed()`, and raises
 * automated critical alerts when a patient's cumulative score jumps by 3+ points inside
 * a rolling 10-second window.
 *
 * ## What it is used for
 * Hospital triage optimization, automated telemetry alert routing, and reducing clinical
 * alarm fatigue by concentrating attention on patients whose NEWS2 risk is rising fastest
 * rather than flooding staff with isolated vital threshold beeps.
 */

import { ChangeDetectionStrategy, Component, inject, input, effect } from '@angular/core';
import { DEFAULT_THRESHOLDS, VitalThresholdConfig } from './models/vitals.models';
import { PatientMonitorService } from './services/patient-monitor.service';
import { DashboardControlsComponent } from './components/dashboard-controls/dashboard-controls.component';
import { AlertRailComponent } from './components/alert-rail/alert-rail.component';
import { VitalsTableComponent } from './components/vitals-table/vitals-table.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [DashboardControlsComponent, AlertRailComponent, VitalsTableComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="icu-shell">
      <app-dashboard-controls />
      <app-alert-rail />
      <app-vitals-table />
      <footer class="icu-footer">
        Thresholds driven by <code>thresholdsConfig</code> input ({{
          monitor.thresholdsConfig().length
        }}
        parameters). Sort and filter apply together; empty filter shows all patients.
      </footer>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        min-height: 100vh;
        font-family: 'IBM Plex Sans', 'Source Sans 3', 'Segoe UI', sans-serif;
        color: #e8eef5;
        background:
          radial-gradient(ellipse at top left, #1a3048 0%, transparent 55%),
          linear-gradient(160deg, #0b121c 0%, #121c2a 45%, #0e1620 100%);
      }
      .icu-shell {
        max-width: 1400px;
        margin: 0 auto;
        padding: 1rem 1.25rem 2rem;
      }
      .icu-footer {
        margin-top: 0.75rem;
        font-size: 0.7rem;
        color: #6b7f94;
      }
      .icu-footer code {
        color: #9ec9ef;
      }
    `,
  ],
})
export class AppComponent {
  readonly monitor = inject(PatientMonitorService);

  /** Dynamic warning / NEWS2 threshold configuration - no hardcoded bands in scoring path. */
  readonly thresholdsConfig = input<VitalThresholdConfig[]>(DEFAULT_THRESHOLDS);

  constructor() {
    effect(() => {
      const next = this.thresholdsConfig();
      if (next !== this.monitor.thresholdsConfig()) {
        this.monitor.setThresholds(next);
      }
    });
  }
}
