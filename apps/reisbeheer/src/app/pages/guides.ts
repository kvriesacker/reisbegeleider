import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { httpResource } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { Guide } from '@reisbegeleider/shared';
import { Avatar } from '../shared/avatar';
import { PageHeader } from '../shared/page-header';
import { badgeClass, percent } from '@reisbegeleider/shared';

@Component({
  selector: 'app-guides',
  imports: [RouterLink, Avatar, PageHeader],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Begeleiders" />
    @if (res.error()) {
      <div class="err">De begeleiders konden niet geladen worden.</div>
    }
    <div class="card">
      <div class="ch">
        <div class="tools">
          <input placeholder="Zoek op naam, land of taal" aria-label="Zoek begeleider" (input)="query.set($any($event.target).value)" />
          <select aria-label="Status" (change)="status.set($any($event.target).value)">
            <option value="">Alle statussen</option>
            @for (s of statuses(); track s) {
              <option>{{ s }}</option>
            }
          </select>
        </div>
        <span class="muted">{{ filtered().length }} begeleiders</span>
      </div>
      <div class="scroll">
        <table>
          <thead><tr><th>Begeleider</th><th>Talen</th><th>Ervaring in</th><th>Reizen</th><th>Score</th><th>Profiel</th><th>Status</th></tr></thead>
          <tbody>
            @for (g of filtered(); track g.id) {
              <tr>
                <td><a class="who" [routerLink]="['/begeleiders', g.id]"><app-avatar [id]="g.id" [name]="g.name" /><span><b>{{ g.name }}</b><small>{{ g.email }}</small></span></a></td>
                <td>{{ g.languages.join(' · ') }}</td>
                <td>{{ g.countries.join(', ') }}</td>
                <td>{{ g.tripsLed }}</td>
                <td>@if (g.rating) {<span class="stars">★</span> {{ g.rating.toFixed(1) }}} @else {<span class="muted">—</span>}</td>
                <td style="min-width: 100px"><div class="bar"><i [style.width.%]="pct(g.docsComplete, 4)" [style.background]="g.docsComplete === 4 ? 'var(--ok)' : 'var(--warn)'"></i></div><span class="muted">{{ g.docsComplete }}/4 onderdelen</span></td>
                <td><span [class]="badge(g.status)">{{ g.status }}</span></td>
              </tr>
            } @empty {
              <tr><td colspan="7" class="empty">{{ res.isLoading() ? 'Laden…' : 'Geen begeleiders gevonden' }}</td></tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class GuidesPage {
  protected readonly res = httpResource<Guide[]>(() => '/api/guides', { defaultValue: [] });
  private readonly guides = computed(() => (this.res.hasValue() ? this.res.value() : []));
  protected readonly query = signal('');
  protected readonly status = signal('');
  protected readonly statuses = computed(() => [...new Set(this.guides().map((g) => g.status))]);
  protected readonly filtered = computed(() => {
    const q = this.query().toLowerCase();
    return this.guides().filter(
      (g) =>
        (!q || [g.name, ...g.countries, ...g.languages].join(' ').toLowerCase().includes(q)) &&
        (!this.status() || g.status === this.status()),
    );
  });
  protected readonly badge = badgeClass;
  protected readonly pct = percent;
}
