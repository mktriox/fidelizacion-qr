import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-progress-bar',
  standalone: true,
  template: `
    <div class="progress">
      <div class="progress-bar" [style.width.%]="clamped"></div>
    </div>
  `,
  styles: [`
    .progress {
      height: 8px;
      background: #e2e8f0;
      border-radius: 999px;
      overflow: hidden;
      margin-top: 4px;
    }
    .progress-bar {
      height: 100%;
      background: var(--success);
      transition: width .3s;
    }
  `]
})
export class ProgressBarComponent {
  @Input() value = 0;

  get clamped(): number {
    return Math.min(100, Math.max(0, this.value));
  }
}
