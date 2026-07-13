import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  FilterVital,
  JUMP_DELTA,
  JUMP_WINDOW_MS,
  SortMode,
  TELEMETRY_INTERVAL_MS,
  VitalKey,
} from '../../models/vitals.models';
import { PatientMonitorService } from '../../services/patient-monitor.service';

@Component({
  selector: 'app-dashboard-controls',
  standalone: true,
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="icu-header">
      <div>
        <h1>ICU Telemetry · NEWS2 Deterioration Monitor</h1>
        <p class="sub">
          Live feed {{ tickMs }}ms · Signals + RxJS · Jump alert ≥{{ jumpDelta }} pts /
          {{ jumpWindowSec }}s · Showing {{ monitor.displayedPatients().length }}/{{
            monitor.patients().length
          }}
        </p>
      </div>
      <div class="controls">
        <label>
          Sort
          <select
            [ngModel]="monitor.sortMode()"
            (ngModelChange)="onSort($event)"
          >
            <option value="risk">Highest risk</option>
            <option value="news2">NEWS2 total</option>
            <option value="rr">Respiration Rate</option>
            <option value="spo2">SpO₂</option>
            <option value="temp">Temperature</option>
            <option value="sbp">Systolic BP</option>
            <option value="hr">Heart Rate</option>
            <option value="consciousness">Consciousness</option>
          </select>
        </label>
        <label>
          Filter failing vital
          <select
            [ngModel]="monitor.filterVital()"
            (ngModelChange)="onFilter($event)"
          >
            <option value="">All patients</option>
            <option value="rr">RR score &gt; 0</option>
            <option value="spo2">SpO₂ score &gt; 0</option>
            <option value="temp">Temp score &gt; 0</option>
            <option value="sbp">SBP score &gt; 0</option>
            <option value="hr">HR score &gt; 0</option>
            <option value="consciousness">Consciousness score &gt; 0</option>
          </select>
        </label>
        <label>
          Sparkline vital
          <select
            [ngModel]="monitor.sparkVital()"
            (ngModelChange)="onSpark($event)"
          >
            <option value="hr">Heart Rate</option>
            <option value="rr">Respiration</option>
            <option value="spo2">SpO₂</option>
            <option value="temp">Temperature</option>
            <option value="sbp">Systolic BP</option>
          </select>
        </label>
      </div>
    </header>
  `,
  styles: [
    `
      .icu-header {
        display: flex;
        flex-wrap: wrap;
        gap: 1rem;
        justify-content: space-between;
        align-items: flex-end;
        margin-bottom: 0.75rem;
        border-bottom: 1px solid rgba(120, 160, 200, 0.25);
        padding-bottom: 0.75rem;
      }
      h1 {
        margin: 0;
        font-size: 1.15rem;
        font-weight: 600;
        letter-spacing: 0.02em;
      }
      .sub {
        margin: 0.25rem 0 0;
        font-size: 0.75rem;
        color: #8fa3b8;
      }
      .controls {
        display: flex;
        flex-wrap: wrap;
        gap: 0.75rem;
      }
      label {
        display: flex;
        flex-direction: column;
        gap: 0.2rem;
        font-size: 0.65rem;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        color: #8fa3b8;
      }
      select {
        background: #152032;
        color: #e8eef5;
        border: 1px solid #2a3f58;
        border-radius: 2px;
        padding: 0.35rem 0.5rem;
        font-size: 0.8rem;
        min-width: 9rem;
      }
    `,
  ],
})
export class DashboardControlsComponent {
  readonly monitor = inject(PatientMonitorService);
  readonly tickMs = TELEMETRY_INTERVAL_MS;
  readonly jumpDelta = JUMP_DELTA;
  readonly jumpWindowSec = JUMP_WINDOW_MS / 1000;

  onSort(mode: SortMode): void {
    this.monitor.setSortMode(mode);
  }

  onFilter(vital: FilterVital): void {
    this.monitor.setFilterVital(vital ?? '');
  }

  onSpark(vital: VitalKey): void {
    this.monitor.setSparkVital(vital);
  }
}
