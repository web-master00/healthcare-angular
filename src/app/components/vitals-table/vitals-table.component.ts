import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { PatientMonitorService } from '../../services/patient-monitor.service';
import { PatientRowComponent } from '../patient-row/patient-row.component';

@Component({
  selector: 'app-vitals-table',
  standalone: true,
  imports: [PatientRowComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="table-wrap">
      <table class="vitals-table">
        <thead>
          <tr>
            <th>Bed</th>
            <th>Patient</th>
            <th>RR</th>
            <th>SpO₂</th>
            <th>Temp</th>
            <th>SBP</th>
            <th>HR</th>
            <th>ACVPU</th>
            <th>Sparkline ({{ monitor.sparkVital() }})</th>
            <th>NEWS2</th>
            <th>Risk</th>
          </tr>
        </thead>
        <tbody>
          @for (p of monitor.displayedPatients(); track p.patientId) {
            <tr app-patient-row [patient]="p" [sparkVital]="monitor.sparkVital()"></tr>
          } @empty {
            <tr>
              <td class="empty" colspan="11">
                No patients match the current failing-vital filter.
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
  styles: [
    `
      .table-wrap {
        overflow-x: auto;
        border: 1px solid #243447;
        border-radius: 3px;
      }
      .vitals-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 0.8rem;
      }
      .vitals-table th {
        text-align: left;
        padding: 0.45rem 0.5rem;
        background: #152032;
        color: #8fa3b8;
        font-size: 0.65rem;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        white-space: nowrap;
        border-bottom: 1px solid #243447;
      }
      .empty {
        padding: 1.25rem 0.75rem;
        text-align: center;
        color: #8fa3b8;
      }
    `,
  ],
})
export class VitalsTableComponent {
  readonly monitor = inject(PatientMonitorService);
}
