import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { VitalKey, VitalReading } from '../../models/vitals.models';
import { sparklinePolyline } from '../../utils/news2';

@Component({
  selector: 'app-sparkline',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg viewBox="0 0 120 28" width="120" height="28" aria-hidden="true">
      <polyline
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
        [attr.points]="points()"
      />
    </svg>
  `,
  styles: [
    `
      :host {
        display: block;
        color: #5ec8ff;
        line-height: 0;
      }
      svg {
        display: block;
      }
    `,
  ],
})
export class SparklineComponent {
  readonly history = input.required<readonly VitalReading[]>();
  readonly vital = input.required<VitalKey>();

  readonly points = computed(() => sparklinePolyline(this.history(), this.vital()));
}
