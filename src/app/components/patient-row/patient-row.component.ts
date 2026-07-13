import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { PatientSnapshot, VitalKey } from '../../models/vitals.models';
import { SparklineComponent } from '../sparkline/sparkline.component';
import { RiskBadgeComponent } from '../risk-badge/risk-badge.component';

@Component({
  selector: 'tr[app-patient-row]',
  standalone: true,
  imports: [DecimalPipe, SparklineComponent, RiskBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.jump]': 'patient().jumpAlert',
  },
  template: `
    <td class="mono">{{ patient().bed }}</td>
    <td>{{ patient().name }}</td>
    <td class="mono" [class.fail]="patient().scores.rr > 0">
      {{ patient().latest.rr | number: '1.0-1' }}
      <sup>{{ patient().scores.rr }}</sup>
    </td>
    <td class="mono" [class.fail]="patient().scores.spo2 > 0">
      {{ patient().latest.spo2 | number: '1.0-1' }}%
      <sup>{{ patient().scores.spo2 }}</sup>
    </td>
    <td class="mono" [class.fail]="patient().scores.temp > 0">
      {{ patient().latest.temp | number: '1.0-1' }}°
      <sup>{{ patient().scores.temp }}</sup>
    </td>
    <td class="mono" [class.fail]="patient().scores.sbp > 0">
      {{ patient().latest.sbp }}
      <sup>{{ patient().scores.sbp }}</sup>
    </td>
    <td class="mono" [class.fail]="patient().scores.hr > 0">
      {{ patient().latest.hr }}
      <sup>{{ patient().scores.hr }}</sup>
    </td>
    <td class="mono" [class.fail]="patient().scores.consciousness > 0">
      {{ patient().latest.consciousness }}
      <sup>{{ patient().scores.consciousness }}</sup>
    </td>
    <td class="spark">
      <app-sparkline [history]="patient().history" [vital]="sparkVital()" />
    </td>
    <td class="mono news2">{{ patient().news2 }}</td>
    <td>
      <app-risk-badge
        [risk]="patient().risk"
        [jumpAlert]="patient().jumpAlert"
        [flash]="patient().jumpAlert || patient().risk === 'red'"
      />
    </td>
  `,
  styles: [
    `
      :host td {
        padding: 0.35rem 0.5rem;
        border-bottom: 1px solid rgba(36, 52, 71, 0.7);
        vertical-align: middle;
      }
      :host:hover td {
        background: rgba(40, 70, 100, 0.2);
      }
      :host.jump td {
        background: rgba(180, 40, 50, 0.12);
      }
      .mono {
        font-family: 'IBM Plex Mono', 'Source Code Pro', 'Consolas', monospace;
        font-variant-numeric: tabular-nums;
      }
      .mono.fail {
        color: #ffb4a8;
      }
      .mono.fail sup {
        color: #ff6b5a;
        font-size: 0.65em;
      }
      .mono.news2 {
        font-weight: 700;
        font-size: 1rem;
      }
      .spark {
        line-height: 0;
      }
    `,
  ],
})
export class PatientRowComponent {
  readonly patient = input.required<PatientSnapshot>();
  readonly sparkVital = input.required<VitalKey>();
}
