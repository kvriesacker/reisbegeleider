import { ChangeDetectionStrategy, Component, computed, inject, input, numberAttribute, signal } from '@angular/core';
import { httpResource } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { GuideWithTrips, TripDetail } from '@reisbegeleider/shared';
import { ApiService } from '../core/api.service';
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
      <div class="card">
        <div class="ch">
          <h2>Begeleiders voor deze reis</h2>
          <div class="tools">
            <span class="pl-need-n" [class.ok]="full()">{{ t.guides.length }}/{{ t.guidesNeeded }} gekozen</span>
            <span class="muted">{{ candidates().length }} kandidaten</span>
            <div class="td-step" role="group" aria-label="Aantal begeleiders nodig">
              <span class="muted">Nodig:</span>
              <button class="btn g sm" aria-label="Eén begeleider minder nodig" [disabled]="saving() || t.guidesNeeded <= 1 || t.guidesNeeded <= t.guides.length"
                (click)="setNeeded(t.id, t.guidesNeeded - 1)">−</button>
              <b aria-live="polite">{{ t.guidesNeeded }}</b>
              <button class="btn g sm" aria-label="Eén begeleider meer nodig" [disabled]="saving() || t.guidesNeeded >= 20"
                (click)="setNeeded(t.id, t.guidesNeeded + 1)">+</button>
            </div>
          </div>
        </div>
        <div class="td-list">
          @for (r of rows(); track r.guide.id) {
            <div class="td-row" [class.td-on]="r.selected" [class.td-off]="r.rejected">
              <a class="who" [routerLink]="['/begeleiders', r.guide.id]">
                <app-avatar [id]="r.guide.id" [name]="r.guide.name" />
                <span><b>{{ r.guide.name }}</b>@if (r.message) {<small>“{{ r.message }}”</small>} @else if (r.guide.phone) {<small>{{ r.guide.phone }}</small>}</span>
              </a>
              <div>
                @if (r.status) {
                  <span [class]="badge(r.status)">Aanmelding: {{ r.status }}</span>
                } @else {
                  <span class="bdg b-pri">Geen aanmelding</span>
                }
              </div>
              <div class="td-trips">
                <small class="muted">Al aangeduid voor {{ r.others.length }} {{ r.others.length === 1 ? 'reis' : 'reizen' }}</small>
                @for (o of r.others; track o.id) {
                  <a class="td-chip" [class.td-clash]="o.clash" [routerLink]="['/reizen', o.id]"
                    [title]="o.clash ? 'Overlapt met deze reis' : ''">@if (o.clash) {⚠ }{{ o.name }} · {{ fd(o.startDate) }}</a>
                }
              </div>
              <div class="td-act">
                @if (r.selected) {
                  <button class="pl-btn on" aria-pressed="true" [disabled]="busy() === r.guide.id"
                    [attr.aria-label]="r.guide.name + ' gekozen. Klik om te verwijderen.'" (click)="toggle(t.id, r.guide, false)">✓ Gekozen</button>
                } @else if (!r.rejected) {
                  <button class="pl-btn" aria-pressed="false" [disabled]="full() || busy() === r.guide.id"
                    [title]="full() ? 'Deze reis heeft al genoeg begeleiders' : ''"
                    [attr.aria-label]="'Kies ' + r.guide.name + ' voor deze reis'" (click)="toggle(t.id, r.guide, true)">Kiezen</button>
                } @else {
                  <span class="pl-off">Afgewezen</span>
                }
              </div>
            </div>
          } @empty {
            <p class="muted">Nog geen kandidaten voor deze reis.</p>
          }
        </div>
      </div>
      @if (toast()) {
        <div class="toast" role="status">{{ toast() }}</div>
      }
    } @else {
      <div class="card">Laden…</div>
    }
  `,
})
export class TripDetailPage {
  private readonly api = inject(ApiService);
  readonly id = input.required({ transform: numberAttribute });
  protected readonly res = httpResource<TripDetail>(() => `/api/trips/${this.id()}`);
  protected readonly fd = formatDate;
  protected readonly days = (d: string) => daysUntil(d);
  protected readonly badge = badgeClass;
  protected readonly pct = percent;
  protected readonly busy = signal<number | null>(null);
  protected readonly toast = signal('');
  protected readonly saving = signal(false);

  protected readonly full = computed(
    () => this.res.hasValue() && this.res.value().guides.length >= this.res.value().guidesNeeded,
  );

  protected setNeeded(tripId: number, n: number) {
    this.saving.set(true);
    this.api.setGuidesNeeded(tripId, n).subscribe({
      next: (r) => {
        this.res.update((t) => t && { ...t, guidesNeeded: r.guidesNeeded });
        this.saving.set(false);
      },
      error: (e) => {
        this.flash(e?.error?.message ?? 'Opslaan mislukt, probeer opnieuw');
        this.saving.set(false);
      },
    });
  }

  protected readonly candidates = computed(() =>
    (this.res.hasValue() ? this.res.value().applications : []).filter((a) => a.status !== 'Afgewezen'),
  );

  /** Selected guides first, then candidates, then rejected applications. One row per guide. */
  protected readonly rows = computed(() => {
    if (!this.res.hasValue()) return [];
    const t = this.res.value();
    const day = (iso: string) => iso.slice(0, 10);
    const byGuide = new Map<number, { guide: GuideWithTrips; status?: string; message?: string | null }>();
    for (const g of t.guides) byGuide.set(g.id, { guide: g });
    // Applications come newest first; keep an open one over a rejected one.
    for (const a of t.applications) {
      const cur = byGuide.get(a.guide.id);
      if (!cur?.status || (cur.status === 'Afgewezen' && a.status !== 'Afgewezen')) {
        byGuide.set(a.guide.id, { guide: cur?.guide ?? a.guide, status: a.status, message: a.message });
      }
    }
    const selectedIds = new Set(t.guides.map((g) => g.id));
    return [...byGuide.values()]
      .map(({ guide, status, message }) => {
        const selected = selectedIds.has(guide.id);
        const others = guide.trips
          .filter((o) => o.id !== t.id)
          .map((o) => ({ ...o, clash: day(o.startDate) <= day(t.endDate) && day(t.startDate) <= day(o.endDate) }));
        return { guide, status, message, selected, rejected: !selected && status === 'Afgewezen', others };
      })
      .sort((a, b) => Number(b.selected) - Number(a.selected) || Number(a.rejected) - Number(b.rejected) || a.guide.name.localeCompare(b.guide.name));
  });

  protected toggle(tripId: number, guide: GuideWithTrips, select: boolean) {
    this.busy.set(guide.id);
    this.api.setAssignment(tripId, guide.id, select).subscribe({
      next: () => {
        this.res.reload();
        this.flash(select ? `${guide.name} gekozen` : `${guide.name} verwijderd`);
        this.busy.set(null);
      },
      error: (e) => {
        this.flash(e?.error?.message ?? 'Opslaan mislukt, probeer opnieuw');
        this.busy.set(null);
      },
    });
  }

  private flash(msg: string) {
    this.toast.set(msg);
    setTimeout(() => this.toast.set(''), 2500);
  }
}
