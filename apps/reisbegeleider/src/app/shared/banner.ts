import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Scene } from './scene';

@Component({
  selector: 'app-banner',
  imports: [Scene],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<section class="ph">
    <app-scene [name]="scene()" />
    <div class="in">
      <h1>{{ title() }}</h1>
      @if (subtitle()) {
        <p>{{ subtitle() }}</p>
      }
      <ng-content />
    </div>
  </section>`,
})
export class Banner {
  readonly scene = input('alps');
  readonly title = input.required<string>();
  readonly subtitle = input<string>();
}
