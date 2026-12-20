import { ChangeDetectionStrategy, Component, computed, input, linkedSignal, signal } from '@angular/core';
import { httpResource } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { Trip } from '@reisbegeleider/shared';
import { PageHeader } from '../shared/page-header';
import { badgeClass, formatDate, percent } from '@reisbegeleider/shared';

@Component({
  selector: 'app-trips',
  imports: [RouterLink, PageHeader],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Reizen" />
    @if (res.error()) {
      <div class="err">De reizen konden niet geladen worden.</div>
    }
    <div class="card">
      <div class="ch">
        <div class="tools">
          <input placeholder="Zoek reis of land" aria-label="Zoek reis" [value]="query()" (input)="query.set($any($event.target).value)" />
          <select aria-label="Status" (change)="status.set($any($event.target).value)">
            <option value="">Alle statussen</option>
            @for (s of statuses(); track s) {
              <option [selected]="s === status()">{{ s }}</option>
            }
          </select>
        </div>
        <span class="muted">{{ filtered().length }} van {{ trips().length }} reizen</span>
      </div>
      <div class="scroll">
        <table>
          <thead><tr><th>Reis</th><th>Type</th><th>Periode</th><th>Begeleider(s)</th><th>Bezetting</th><th>Status</th><th></th></tr></thead>
          <tbody>
            @for (t of filtered(); track t.id) {
              <tr>
                <td><a [routerLink]="['/reizen', t.id]"><b>{{ t.name }}</b></a><br /><span class="muted">{{ t.destination }}</span></td>
                <td>{{ t.type }}</td>
                <td style="white-space: nowrap">{{ fd(t.startDate) }} – {{ fd(t.endDate) }}</td>
                <td>{{ guideNames(t) }}</td>
                <td style="min-width: 110px"><div class="bar"><i [style.width.%]="pct(t.participants, t.capacity)"></i></div><span class="muted">{{ t.participants }}/{{ t.capacity }}</span></td>
                <td><span [class]="badge(t.status)">{{ t.status }}</span></td>
                <td><a class="btn l sm" [routerLink]="['/reizen', t.id]">Open</a></td>
              </tr>
            } @empty {
              <tr><td colspan="7" class="empty">{{ res.isLoading() ? 'Laden…' : 'Geen reizen gevonden' }}</td></tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class TripsPage {
  /** `?q=` from the header search box. */
  readonly q = input<string>();

  protected readonly res = httpResource<Trip[]>(() => '/api/trips', { defaultValue: [] });
  protected readonly trips = computed(() => (this.res.hasValue() ? this.res.value() : []));
  protected readonly query = linkedSignal(() => this.q() ?? '');
  protected readonly status = signal('');
  protected readonly statuses = computed(() => [...new Set(this.trips().map((t) => t.status))]);
  protected readonly filtered = computed(() => {
    const q = this.query().toLowerCase();
    return this.trips().filter(
      (t) =>
        (!q || (t.name + ' ' + t.destination).toLowerCase().includes(q)) &&
        (!this.status() || t.status === this.status()),
    );
  });

  protected readonly fd = formatDate;
  protected readonly badge = badgeClass;
  protected readonly pct = percent;
  protected guideNames(t: Trip) {
    return t.guides.map((g) => g.name).join(', ') || '—';
  }
}
