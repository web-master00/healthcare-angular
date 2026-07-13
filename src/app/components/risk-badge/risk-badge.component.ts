import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { UpperCasePipe } from '@angular/common';
import { RiskLevel } from '../../models/vitals.models';

@Component({
  selector: 'app-risk-badge',
  standalone: true,
  imports: [UpperCasePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="risk-cell"
      [class.green]="risk() === 'green'"
      [class.yellow]="risk() === 'yellow'"
      [class.amber]="risk() === 'amber'"
      [class.red]="risk() === 'red'"
      [class.flash]="flash()"
    >
      {{ risk() | uppercase }}
      @if (jumpAlert()) {
        <span class="jump-tag">JUMP</span>
      }
    </div>
  `,
  styles: [
    `
      .risk-cell {
        display: inline-flex;
        align-items: center;
        gap: 0.35rem;
        min-width: 4.5rem;
        justify-content: center;
        padding: 0.25rem 0.45rem;
        border-radius: 2px;
        font-size: 0.68rem;
        font-weight: 700;
        letter-spacing: 0.04em;
      }
      .green {
        background: #1a3d2a;
        color: #7dffa8;
        border: 1px solid #2e7d4a;
      }
      .yellow {
        background: #3d3a12;
        color: #ffe566;
        border: 1px solid #a89420;
      }
      .amber {
        background: #4a2e0e;
        color: #ffb347;
        border: 1px solid #c77820;
      }
      .red {
        background: #4a1218;
        color: #ff8a95;
        border: 1px solid #c43c4a;
      }
      .flash {
        animation: flash 0.7s ease-in-out infinite alternate;
      }
      .jump-tag {
        font-size: 0.55rem;
        background: #ff2d4a;
        color: #fff;
        padding: 0.1rem 0.25rem;
        border-radius: 2px;
      }
      @keyframes flash {
        from {
          filter: brightness(1);
          box-shadow: 0 0 0 transparent;
        }
        to {
          filter: brightness(1.35);
          box-shadow: 0 0 10px rgba(255, 60, 80, 0.45);
        }
      }
    `,
  ],
})
export class RiskBadgeComponent {
  readonly risk = input.required<RiskLevel>();
  readonly jumpAlert = input(false);
  readonly flash = input(false);
}
