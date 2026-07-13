import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { PatientMonitorService } from '../../services/patient-monitor.service';

@Component({
  selector: 'app-alert-rail',
  standalone: true,
  imports: [DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (monitor.alerts().length) {
      <aside class="alert-rail" aria-live="assertive">
        @for (a of monitor.alerts().slice(0, 5); track a.timestamp + a.patientId) {
          <div class="alert-chip">
            <strong>{{ a.bed }}</strong> {{ a.name }} · NEWS2
            {{ a.previousScore }}→{{ a.currentScore }} (+{{ a.delta }})
            <span class="ago">{{ a.timestamp | date: 'HH:mm:ss' }}</span>
          </div>
        }
      </aside>
    }
  `,
  styles: [
    `
      .alert-rail {
        display: flex;
        flex-wrap: wrap;
        gap: 0.4rem;
        margin-bottom: 0.75rem;
      }
      .alert-chip {
        background: #3a1218;
        border: 1px solid #c43c4a;
        color: #ffc9cf;
        font-size: 0.72rem;
        padding: 0.3rem 0.55rem;
        border-radius: 2px;
        animation: flash 0.8s ease-in-out infinite alternate;
      }
      .ago {
        margin-left: 0.4rem;
        opacity: 0.7;
      }
      @keyframes flash {
        from {
          filter: brightness(1);
        }
        to {
          filter: brightness(1.35);
          box-shadow: 0 0 10px rgba(255, 60, 80, 0.45);
        }
      }
    `,
  ],
})
export class AlertRailComponent {
  readonly monitor = inject(PatientMonitorService);
}
