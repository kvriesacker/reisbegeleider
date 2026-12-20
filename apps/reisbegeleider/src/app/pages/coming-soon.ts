import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '../shared/icon';

@Component({
  selector: 'app-coming-soon',
  imports: [RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="card soon">
      <div class="ic"><app-icon [name]="icon()" /></div>
      <h2>{{ name() }} komt binnenkort</h2>
      <p class="muted">Deze pagina staat al in het ontwerp, maar is nog niet gekoppeld aan echte gegevens.</p>
      <a class="btn" routerLink="/">Terug naar start</a>
    </div>
  `,
})
export class ComingSoonPage {
  /** Bound from the route's data. */
  readonly name = input('Pagina');
  readonly icon = input('info');
}
