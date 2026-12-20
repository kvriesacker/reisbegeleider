import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { httpResource } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { Application, Guide, Trip } from '@reisbegeleider/shared';
import { Avatar } from '../shared/avatar';
import { Icon } from '../shared/icon';
import { PageHeader } from '../shared/page-header';
import { badgeClass, chartColors, daysUntil, formatDate, percent } from '@reisbegeleider/shared';

const MONTHS = ['Jan', 'Feb', 'Mrt', 'Apr', 'Mei', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dec'];

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, Avatar, Icon, PageHeader],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Dashboard" crumb="Overzicht" />
    @if (error()) {
      <div class="err">De gegevens konden niet geladen worden. Probeer het later opnieuw.</div>
    }

    <div class="grid g4 mb20">
      @for (s of stats(); track s.label) {
        <div class="card stat">
          <div><p>{{ s.label }}</p><b>{{ s.value }}</b><p [class]="s.bad ? 'down' : 'up'">{{ s.note }}</p></div>
          <span class="ic" [style.background]="s.bg" [style.color]="s.fg"><app-icon [name]="s.icon" /></span>
        </div>
      }
    </div>

    <div class="grid g2 mb20">
      <div class="card">
        <div class="ch">
          <h2>Reizen per vertrekmaand</h2>
          <div class="leg row-leg">
            <div><i style="background: var(--pri)"></i>Reizen</div>
            <div><i style="background: var(--sec)"></i>Met begeleider</div>
          </div>
        </div>
        <div class="chart">
          @for (m of perMonth(); track m.label) {
            <div>
              <span class="s">
                <i [style.height.%]="(m.total / maxPerMonth()) * 100" style="background: var(--pri)" [title]="m.total + ' reizen'"></i>
                <i [style.height.%]="(m.guided / maxPerMonth()) * 100" style="background: var(--sec)" [title]="m.guided + ' met begeleider'"></i>
              </span>
              {{ m.label }}
            </div>
          }
        </div>
      </div>
      @if (next(); as n) {
        <div class="card hero">
          <h2 style="font-size: 14px; opacity: 0.85">Eerstvolgende vertrek</h2>
          <div style="font-size: 22px; font-weight: 600; margin-top: 6px">{{ n.name }}</div>
          <p>{{ n.destination }} · {{ fd(n.startDate) }} – {{ fd(n.endDate) }}</p>
          <div class="count">
            <div><b>{{ days(n.startDate) }}</b>dagen</div>
            <div><b>{{ n.participants }}/{{ n.capacity }}</b>deelnemers</div>
            <div><b>{{ n.guides.length }}</b>begeleider</div>
          </div>
          <a class="btn" style="background: #fff; color: var(--pri); margin-top: 18px" [routerLink]="['/reizen', n.id]">Reis openen</a>
        </div>
      } @else {
        <div class="card hero"><h2>Geen komende vertrekken</h2></div>
      }
    </div>

    <div class="grid g2 mb20">
      <div class="card">
        <div class="ch"><h2>Reizen die aandacht vragen</h2><a routerLink="/reizen">Alle reizen →</a></div>
        <div class="scroll">
          <table>
            <thead><tr><th>Reis</th><th>Vertrek</th><th>Bezetting</th><th>Status</th></tr></thead>
            <tbody>
              @for (t of attention(); track t.id) {
                <tr>
                  <td><a [routerLink]="['/reizen', t.id]"><b>{{ t.name }}</b></a><br /><span class="muted">{{ t.destination }}</span></td>
                  <td>{{ fd(t.startDate) }}</td>
                  <td style="min-width: 120px"><div class="bar"><i [style.width.%]="pct(t.participants, t.capacity)"></i></div><span class="muted">{{ t.participants }}/{{ t.capacity }}</span></td>
                  <td><span [class]="badge(t.status)">{{ t.status }}</span></td>
                </tr>
              } @empty {
                <tr><td colspan="4" class="empty">Alles in orde</td></tr>
              }
            </tbody>
          </table>
        </div>
      </div>
      <div class="card">
        <h2 style="margin-bottom: 12px">Reistypes</h2>
        <div class="donut" [style.background]="donut()"><span><b>{{ trips().length }}</b>reizen</span></div>
        <div class="leg">
          @for (t of types(); track t.type; let i = $index) {
            <div><i [style.background]="colors[i]"></i>{{ t.type }}<b>{{ t.count }}</b></div>
          }
        </div>
      </div>
    </div>

    <div class="grid g11">
      <div class="card">
        <div class="ch"><h2>Recente aanmeldingen</h2><a routerLink="/aanmeldingen">Bekijk alle →</a></div>
        <div class="list">
          @for (a of applications().slice(0, 5); track a.id) {
            <div class="li">
              <app-avatar [id]="a.guide.id" [name]="a.guide.name" />
              <div style="flex: 1"><b style="font-size: 14px">{{ a.guide.name }}</b><p>voor {{ a.trip.name }} · {{ fd(a.createdAt) }}</p></div>
              <span [class]="badge(a.status)">{{ a.status }}</span>
            </div>
          } @empty {
            <p class="muted">Nog geen aanmeldingen.</p>
          }
        </div>
      </div>
      <div class="card">
        <div class="ch"><h2>Best beoordeeld</h2><a routerLink="/begeleiders">Begeleiders →</a></div>
        <div class="list">
          @for (g of topGuides(); track g.id) {
            <a class="li" [routerLink]="['/begeleiders', g.id]">
              <app-avatar [id]="g.id" [name]="g.name" />
              <div style="flex: 1"><b style="font-size: 14px">{{ g.name }}</b><p>{{ g.tripsLed }} reizen begeleid</p></div>
              <span><span class="stars">★</span> {{ g.rating?.toFixed(1) }}</span>
            </a>
          }
        </div>
      </div>
    </div>
  `,
})
export class DashboardPage {
  private readonly tripsRes = httpResource<Trip[]>(() => '/api/trips', { defaultValue: [] });
  private readonly guidesRes = httpResource<Guide[]>(() => '/api/guides', { defaultValue: [] });
  private readonly appsRes = httpResource<Application[]>(() => '/api/applications', { defaultValue: [] });

  protected readonly colors = chartColors;
  protected readonly fd = formatDate;
  protected readonly days = (d: string) => daysUntil(d);
  protected readonly badge = badgeClass;
  protected readonly pct = percent;

  protected readonly error = computed(() => !!(this.tripsRes.error() || this.guidesRes.error() || this.appsRes.error()));
  protected readonly trips = computed(() => (this.tripsRes.hasValue() ? this.tripsRes.value() : []));
  protected readonly guides = computed(() => (this.guidesRes.hasValue() ? this.guidesRes.value() : []));
  protected readonly applications = computed(() => (this.appsRes.hasValue() ? this.appsRes.value() : []));

  protected readonly stats = computed(() => {
    const trips = this.trips();
    return [
      { label: 'Geplande reizen', value: trips.length, note: 'In de database', icon: 'trip', fg: 'var(--pri)', bg: 'var(--pri2)', bad: false },
      { label: 'Actieve begeleiders', value: this.guides().filter((g) => g.status === 'Actief').length, note: `${this.guides().length} in totaal`, icon: 'users', fg: 'var(--sec)', bg: 'var(--sec2)', bad: false },
      { label: 'Open aanmeldingen', value: this.applications().filter((a) => a.status === 'Nieuw').length, note: 'Nieuw, nog te bekijken', icon: 'inbox', fg: 'var(--warn)', bg: 'var(--warnb)', bad: false },
      { label: 'Reizen zonder begeleider', value: trips.filter((t) => !t.guides.length).length, note: 'Actie nodig', icon: 'check', fg: 'var(--bad)', bg: 'var(--badb)', bad: true },
    ];
  });

  protected readonly perMonth = computed(() =>
    MONTHS.map((label, i) => {
      const inMonth = this.trips().filter((t) => Number(t.startDate.slice(5, 7)) === i + 1);
      return { label, total: inMonth.length, guided: inMonth.filter((t) => t.guides.length).length };
    }),
  );
  protected readonly maxPerMonth = computed(() => Math.max(1, ...this.perMonth().map((m) => m.total)));

  protected readonly next = computed(() => this.trips().find((t) => daysUntil(t.startDate) >= 0));
  protected readonly attention = computed(() => this.trips().filter((t) => t.status !== 'Bevestigd' && t.status !== 'Volzet'));

  protected readonly types = computed(() => {
    const counts = new Map<string, number>();
    for (const t of this.trips()) counts.set(t.type, (counts.get(t.type) ?? 0) + 1);
    return [...counts].map(([type, count]) => ({ type, count }));
  });
  protected readonly donut = computed(() => {
    const total = this.trips().length || 1;
    let acc = 0;
    const parts = this.types().map((t, i) => {
      const from = acc;
      acc += (t.count / total) * 360;
      return `${chartColors[i]} ${from}deg ${acc}deg`;
    });
    return parts.length ? `conic-gradient(${parts.join(',')})` : 'var(--line)';
  });

  protected readonly topGuides = computed(() =>
    this.guides()
      .filter((g) => g.rating)
      .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
      .slice(0, 5),
  );
}
