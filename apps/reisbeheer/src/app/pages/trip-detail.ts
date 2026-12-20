import { ChangeDetectionStrategy, Component, input, numberAttribute } from '@angular/core';
import { httpResource } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { TripDetail } from '@reisbegeleider/shared';
import { Avatar } from '../shared/avatar';
import { Icon } from '../shared/icon';
import { PageHeader } from '../shared/page-header';
import { badgeClass, daysUntil, formatDate, percent } from '@reisbegeleider/shared';

@Component({
  selector: 'app-trip-detail',
  imports: [RouterLink, Avatar, Icon, PageHeader],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (res.error()) {
      <app-page-header title="Reis niet gevonden" crumb="Reizen" />
      <div class="err">Deze reis bestaat niet of kon niet geladen worden. <a routerLink="/reizen">Terug naar reizen</a></div>
    } @else if (res.hasValue()) {
      @let t = res.value();
      <app-page-header [title]="t.name" [crumb]="'Reizen / ' + t.name" />
      <div class="grid g4 mb20">
        <div class="card stat"><div><p>Bestemming</p><b style="font-size: 20px">{{ t.destination }}</b><p>{{ t.type }}</p></div><span class="ic" style="background: var(--pri2); color: var(--pri)"><app-icon name="trip" /></span></div>
        <div class="card stat"><div><p>Vertrek over</p><b>{{ days(t.startDate) }} dagen</b><p>{{ fd(t.startDate) }} – {{ fd(t.endDate) }}</p></div><span class="ic" style="background: var(--sec2); color: var(--sec)"><app-icon name="cal" /></span></div>
        <div class="card stat"><div><p>Deelnemers</p><b>{{ t.participants }}/{{ t.capacity }}</b><div class="bar" style="width: 140px"><i [style.width.%]="pct(t.participants, t.capacity)"></i></div></div><span class="ic" style="background: var(--okb); color: var(--ok)"><app-icon name="users" /></span></div>
        <div class="card stat"><div><p>Status</p><b style="font-size: 18px"><span [class]="badge(t.status)">{{ t.status }}</span></b></div><span class="ic" style="background: var(--warnb); color: var(--warn)"><app-icon name="check" /></span></div>
      </div>
      <div class="grid g11">
        <div class="card">
          <h2 style="margin-bottom: 12px">Begeleiding</h2>
          <div class="list">
            @for (g of t.guides; track g.id) {
              <a class="li" [routerLink]="['/begeleiders', g.id]"><app-avatar [id]="g.id" [name]="g.name" /><div><b style="font-size: 14px">{{ g.name }}</b><p>{{ g.phone }}</p></div></a>
            } @empty {
              <p class="muted">Nog geen begeleider toegewezen.</p>
            }
          </div>
        </div>
        <div class="card">
          <h2 style="margin-bottom: 12px">Kandidaten ({{ t.applications.length }})</h2>
          <div class="list">
            @for (a of t.applications; track a.id) {
              <div class="li"><app-avatar [id]="a.guide.id" [name]="a.guide.name" /><div style="flex: 1"><b style="font-size: 14px">{{ a.guide.name }}</b><p>{{ a.message }}</p></div><span [class]="badge(a.status)">{{ a.status }}</span></div>
            } @empty {
              <p class="muted">Geen aanmeldingen voor deze reis.</p>
            }
          </div>
        </div>
      </div>
    } @else {
      <div class="card">Laden…</div>
    }
  `,
})
export class TripDetailPage {
  readonly id = input.required({ transform: numberAttribute });
  protected readonly res = httpResource<TripDetail>(() => `/api/trips/${this.id()}`);
  protected readonly fd = formatDate;
  protected readonly days = (d: string) => daysUntil(d);
  protected readonly badge = badgeClass;
  protected readonly pct = percent;
}
