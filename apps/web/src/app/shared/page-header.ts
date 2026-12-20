import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-page-header',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="ph">
    <div>
      <h1>{{ title() }}</h1>
      <div class="crumb"><a routerLink="/">Home</a> / {{ crumb() ?? title() }}</div>
    </div>
    <div class="tools"><ng-content /></div>
  </div>`,
})
export class PageHeader {
  readonly title = input.required<string>();
  readonly crumb = input<string>();
}
