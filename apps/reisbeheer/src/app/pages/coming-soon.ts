import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-coming-soon',
  imports: [RouterLink, PageHeader],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header [title]="name()" />
    <div class="card empty">
      <h2>{{ name() }} komt binnenkort</h2>
      <p>Deze pagina staat al in het ontwerp, maar is nog niet gekoppeld aan echte gegevens.</p>
      <a class="btn l" routerLink="/">Terug naar dashboard</a>
    </div>
  `,
})
export class ComingSoonPage {
  /** Bound from the route's `data.name`. */
  readonly name = input('Pagina');
}
