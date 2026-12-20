import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { httpResource } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { AssignmentResult, Planning, PlanningApplication, PlanningTrip, badgeClass, formatDate } from '@reisbegeleider/shared';
import { ApiService } from '../core/api.service';
import { Avatar } from '../shared/avatar';
import { Icon } from '../shared/icon';
import { PageHeader } from '../shared/page-header';

type CellKind = 'selected' | 'candidate' | 'rejected' | 'none';

interface Cell {
  guideId: number;
  guideName: string;
  kind: CellKind;
  /** Status of the guide's application for this trip, if any. */
  status?: string;
  /** Names of other selected trips of this guide that overlap in time. */
  conflict?: string;
}

/** Row height and guide column width in px. Must match `.pl` in styles.css. */
const ROW_H = 60;
const COL_W = 124;
/** Extra rows/columns rendered outside the viewport so fast scrolling doesn't show gaps. */
const OVERSCAN = 4;

const day = (iso: string) => iso.slice(0, 10);
const overlaps = (a: PlanningTrip, b: PlanningTrip) =>
  day(a.startDate) <= day(b.endDate) && day(b.startDate) <= day(a.endDate);

/**
 * Planning grid: trips by date (rows) × guides (columns). A guide can only be selected for trips they applied for.
 * Only the rows and columns in view are rendered, so it stays fast with hundreds of trips and guides.
 */
@Component({
  selector: 'app-planning',
  imports: [RouterLink, Avatar, Icon, PageHeader],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'fullscreen.set(false)' },
  template: `
    <app-page-header title="Planning" />
    @if (res.error()) {
      <div class="err">De planning kon niet geladen worden.</div>
    }
    <div class="card pl-card" [class.pl-full]="fullscreen()" [attr.role]="fullscreen() ? 'dialog' : null"
      [attr.aria-modal]="fullscreen() || null" [attr.aria-label]="fullscreen() ? 'Planning, volledig scherm' : null">
      <div class="ch">
        <div class="tools">
          <input placeholder="Zoek reis of bestemming" aria-label="Zoek reis" [value]="query()" (input)="query.set($any($event.target).value)" />
          <input placeholder="Zoek begeleider" aria-label="Zoek begeleider" [value]="guideQuery()" (input)="guideQuery.set($any($event.target).value)" />
          <label class="chk">
            <input type="checkbox" [checked]="upcoming()" (change)="upcoming.set($any($event.target).checked)" />
            Enkel komende reizen
          </label>
        </div>
        <div class="tools">
          <span class="muted">{{ trips().length }} reizen · {{ unstaffed() }} onderbezet · {{ guides().length }} begeleiders</span>
          @if (hasFilters()) {
            <button class="btn l sm" (click)="clearFilters()"><app-icon name="filter" />Filters wissen</button>
          }
          <button class="btn g sm" (click)="fullscreen.set(!fullscreen())" [attr.aria-pressed]="fullscreen()">
            <app-icon [name]="fullscreen() ? 'shrink' : 'expand'" />{{ fullscreen() ? 'Sluiten' : 'Volledig scherm' }}
          </button>
        </div>
      </div>
      @if (filterTrip(); as ft) {
        <p class="pl-active" role="status">Enkel begeleiders voor <b>{{ ft.name }}</b> ({{ guides().length }})</p>
      }
      <div class="leg row-leg pl-leg">
        <div><i style="background: var(--pri)"></i>Gekozen</div>
        <div><i style="border: 1px dashed var(--pri)"></i>Kandidaat: klik om te kiezen</div>
        <div><i style="background: var(--line)"></i>Geen kandidaat</div>
        <div><i style="background: var(--okb); border: 1px solid var(--ok)"></i>Genoeg begeleiders</div>
        <div><i style="background: var(--warnb); border: 1px solid var(--warn)"></i>Nog niet genoeg</div>
      </div>
      <div #wrap class="pl-wrap" role="region" aria-label="Planningsrooster" tabindex="0" (scroll)="onScroll()">
        <table class="pl">
          <thead>
            <tr>
              <th class="pl-corner" scope="col">Reis</th>
              @if (cols().start) {
                <th class="pl-sp" aria-hidden="true" [style.width.px]="cols().start * colW" [style.min-width.px]="cols().start * colW"></th>
              }
              @for (g of visibleGuides(); track g.id) {
                <th scope="col">
                  <a class="pl-guide" [routerLink]="['/begeleiders', g.id]" [title]="g.name + ' (' + g.status + ')'">
                    <app-avatar [id]="g.id" [name]="g.name" [size]="30" />
                    <span class="pl-gname">{{ g.name }}</span>
                    <span class="bdg" [class.b-ok]="g.count" [class.b-pri]="!g.count">{{ g.count }} {{ g.count === 1 ? 'reis' : 'reizen' }}</span>
                  </a>
                </th>
              }
              @if (cols().after) {
                <th class="pl-sp" aria-hidden="true" [style.width.px]="cols().after * colW" [style.min-width.px]="cols().after * colW"></th>
              }
            </tr>
          </thead>
          <tbody>
            @if (rowWindow().start) {
              <tr class="pl-sprow" aria-hidden="true"><td [style.height.px]="rowWindow().start * rowH"></td></tr>
            }
            @for (r of rows(); track r.trip.id) {
              <tr [class.pl-has]="r.full" [class.pl-part]="!r.full && r.trip.guideIds.length" [class.pl-sel]="tripFilter() === r.trip.id">
                <th scope="row" class="pl-trip" [class.pl-need]="!r.trip.guideIds.length">
                  <div class="pl-tname">
                    <b [title]="r.trip.name + ' · ' + r.trip.destination">{{ r.trip.name }}</b>
                    <span class="pl-need-n" [class.ok]="r.full" [title]="r.trip.guideIds.length + ' van ' + r.trip.guidesNeeded + ' begeleiders gekozen'">{{ r.trip.guideIds.length }}/{{ r.trip.guidesNeeded }}</span>
                    <button class="pl-filter" [class.on]="tripFilter() === r.trip.id" [attr.aria-pressed]="tripFilter() === r.trip.id"
                      [attr.aria-label]="(tripFilter() === r.trip.id ? 'Filter uitzetten voor ' : 'Toon enkel begeleiders voor ') + r.trip.name"
                      [title]="tripFilter() === r.trip.id ? 'Filter uitzetten' : 'Toon enkel begeleiders voor deze reis'"
                      (click)="toggleTripFilter(r.trip.id)"><app-icon name="filter" /></button>
                  </div>
                  <div class="pl-meta">
                    <span [class]="badge(r.trip.status)">{{ r.trip.status }}</span>
                    <small>{{ fd(r.trip.startDate) }} – {{ fd(r.trip.endDate) }} · {{ r.trip.destination }}</small>
                  </div>
                </th>
                @if (cols().start) {
                  <td class="pl-sp" aria-hidden="true"></td>
                }
                @for (c of r.cells; track c.guideId) {
                  <td>
                    @switch (c.kind) {
                      @case ('selected') {
                        <button class="pl-btn on" aria-pressed="true" [disabled]="busy() === key(r.trip.id, c.guideId)"
                          [attr.aria-label]="c.guideName + ' gekozen voor ' + r.trip.name + '. Klik om te verwijderen.'"
                          (click)="toggle(r.trip, c, false)">✓ Gekozen</button>
                      }
                      @case ('candidate') {
                        <button class="pl-btn" aria-pressed="false" [disabled]="r.full || busy() === key(r.trip.id, c.guideId)"
                          [title]="r.full ? 'Deze reis heeft al genoeg begeleiders' : 'Aanmelding: ' + c.status"
                          [attr.aria-label]="c.guideName + ' is kandidaat voor ' + r.trip.name + ' (' + c.status + '). Klik om te kiezen.'"
                          (click)="toggle(r.trip, c, true)">Kandidaat</button>
                      }
                      @case ('rejected') {
                        <span class="pl-off" title="Aanmelding afgewezen">Afgewezen</span>
                      }
                      @default {
                        <span class="pl-none" title="Geen aanmelding"><span class="sr">Geen kandidaat</span></span>
                      }
                    }
                    @if (c.conflict) {
                      <small class="pl-warn" [title]="'Overlapt met ' + c.conflict">⚠ overlapt</small>
                    }
                  </td>
                }
                @if (cols().after) {
                  <td class="pl-sp" aria-hidden="true"></td>
                }
              </tr>
            } @empty {
              <tr><td [attr.colspan]="visibleGuides().length + 3" class="empty">{{ res.isLoading() ? 'Laden…' : 'Geen reizen gevonden' }}</td></tr>
            }
            @if (rowWindow().after) {
              <tr class="pl-sprow" aria-hidden="true"><td [style.height.px]="rowWindow().after * rowH"></td></tr>
            }
          </tbody>
        </table>
      </div>
    </div>
    @if (toast()) {
      <div class="toast" role="status">{{ toast() }}</div>
    }
  `,
})
export class PlanningPage {
  private readonly api = inject(ApiService);
  protected readonly res = httpResource<Planning>(() => '/api/planning');
  private readonly data = computed(() => (this.res.hasValue() ? this.res.value() : null));
  private readonly wrap = viewChild.required<ElementRef<HTMLElement>>('wrap');

  protected readonly rowH = ROW_H;
  protected readonly colW = COL_W;
  protected readonly query = signal('');
  protected readonly guideQuery = signal('');
  protected readonly upcoming = signal(true);
  protected readonly fullscreen = signal(false);
  /** Trip whose guides (selected or applied, not rejected) are the only columns shown. */
  protected readonly tripFilter = signal<number | null>(null);
  protected readonly busy = signal<string | null>(null);
  protected readonly toast = signal('');
  protected readonly fd = formatDate;
  protected readonly badge = badgeClass;
  protected readonly key = (tripId: number, guideId: number) => `${tripId}-${guideId}`;

  /** Scroll position and size of the grid viewport. */
  private readonly view = signal({ top: 0, left: 0, width: 1200, height: 800 });

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const el = this.wrap().nativeElement;
      const ro = new ResizeObserver(() => this.measure());
      ro.observe(el);
      destroyRef.onDestroy(() => ro.disconnect());
    });
  }

  private frame = 0;
  protected onScroll() {
    if (this.frame) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      this.measure();
    });
  }

  private measure() {
    const el = this.wrap().nativeElement;
    this.view.set({ top: el.scrollTop, left: el.scrollLeft, width: el.clientWidth, height: el.clientHeight });
  }

  /** Number of trips each guide has been selected for (over all trips, not just the filtered ones). */
  private readonly assignedCount = computed(() => {
    const count = new Map<number, number>();
    for (const t of this.data()?.trips ?? []) for (const g of t.guideIds) count.set(g, (count.get(g) ?? 0) + 1);
    return count;
  });

  protected readonly filterTrip = computed(() => this.data()?.trips.find((t) => t.id === this.tripFilter()) ?? null);

  /** Guides linked to the filtered trip: selected for it, or with an application that wasn't rejected. */
  private readonly filterGuideIds = computed(() => {
    const trip = this.filterTrip();
    if (!trip) return null;
    const ids = new Set(trip.guideIds);
    for (const a of this.data()?.applications ?? []) if (a.tripId === trip.id && a.status !== 'Afgewezen') ids.add(a.guideId);
    return ids;
  });

  protected readonly hasFilters = computed(
    () => this.tripFilter() !== null || !!this.query().trim() || !!this.guideQuery().trim() || !this.upcoming(),
  );

  protected toggleTripFilter(id: number) {
    this.tripFilter.update((cur) => (cur === id ? null : id));
  }

  protected clearFilters() {
    this.tripFilter.set(null);
    this.query.set('');
    this.guideQuery.set('');
    this.upcoming.set(true);
  }

  protected readonly guides = computed(() => {
    const q = this.guideQuery().trim().toLowerCase();
    const count = this.assignedCount();
    const only = this.filterGuideIds();
    return (this.data()?.guides ?? [])
      .filter((g) => (!only || only.has(g.id)) && (!q || g.name.toLowerCase().includes(q)))
      .map((g) => ({ ...g, count: count.get(g.id) ?? 0 }));
  });

  protected readonly trips = computed(() => {
    const q = this.query().trim().toLowerCase();
    const today = new Date().toISOString().slice(0, 10);
    return (this.data()?.trips ?? []).filter(
      (t) => (!this.upcoming() || day(t.endDate) >= today) && (!q || `${t.name} ${t.destination}`.toLowerCase().includes(q)),
    );
  });

  protected readonly unstaffed = computed(() => this.trips().filter((t) => t.guideIds.length < t.guidesNeeded).length);

  /** Guide columns in view: `start` columns are skipped before, `after` columns after. */
  protected readonly cols = computed(() => {
    const { left, width } = this.view();
    const total = this.guides().length;
    const start = Math.max(0, Math.floor(left / COL_W) - OVERSCAN);
    const end = Math.min(total, Math.ceil((left + width) / COL_W) + OVERSCAN);
    return { start, end, after: Math.max(0, total - end) };
  });

  protected readonly rowWindow = computed(() => {
    const { top, height } = this.view();
    const total = this.trips().length;
    const start = Math.max(0, Math.floor(top / ROW_H) - OVERSCAN);
    const end = Math.min(total, Math.ceil((top + height) / ROW_H) + OVERSCAN);
    return { start, end, after: Math.max(0, total - end) };
  });

  protected readonly visibleGuides = computed(() => this.guides().slice(this.cols().start, this.cols().end));

  /** Per trip/guide pair the application that counts: an open one wins over a rejected one. */
  private readonly applications = computed(() => {
    const map = new Map<string, PlanningApplication>();
    for (const a of this.data()?.applications ?? []) {
      const k = this.key(a.tripId, a.guideId);
      const prev = map.get(k);
      if (!prev || prev.status === 'Afgewezen' || a.status !== 'Afgewezen') map.set(k, a);
    }
    return map;
  });

  /** Selected trips per guide, for the overlap warning. */
  private readonly tripsOf = computed(() => {
    const map = new Map<number, PlanningTrip[]>();
    for (const t of this.data()?.trips ?? []) for (const g of t.guideIds) map.set(g, [...(map.get(g) ?? []), t]);
    return map;
  });

  protected readonly rows = computed(() => {
    const { start, end } = this.rowWindow();
    const guides = this.visibleGuides();
    const apps = this.applications();
    const tripsOf = this.tripsOf();
    return this.trips()
      .slice(start, end)
      .map((trip) => ({
        trip,
        full: trip.guideIds.length >= trip.guidesNeeded,
        cells: guides.map((g): Cell => {
          const app = apps.get(this.key(trip.id, g.id));
          const kind: CellKind = trip.guideIds.includes(g.id)
            ? 'selected'
            : !app
              ? 'none'
              : app.status === 'Afgewezen'
                ? 'rejected'
                : 'candidate';
          const clash =
            kind === 'selected' || kind === 'candidate'
              ? (tripsOf.get(g.id) ?? []).filter((o) => o.id !== trip.id && overlaps(o, trip)).map((o) => o.name)
              : [];
          return { guideId: g.id, guideName: g.name, kind, status: app?.status, conflict: clash.join(', ') || undefined };
        }),
      }));
  });

  protected toggle(trip: PlanningTrip, c: Cell, select: boolean) {
    const k = this.key(trip.id, c.guideId);
    this.busy.set(k);
    this.api.setAssignment(trip.id, c.guideId, select).subscribe({
      next: (r) => {
        this.apply(r);
        this.flash(select ? `${c.guideName} gekozen voor ${trip.name}` : `${c.guideName} verwijderd van ${trip.name}`);
        this.busy.set(null);
      },
      error: (e) => {
        this.flash(e?.error?.message ?? 'Opslaan mislukt, probeer opnieuw');
        this.busy.set(null);
      },
    });
  }

  private apply(r: AssignmentResult) {
    this.res.update(
      (p) =>
        p && {
          ...p,
          trips: p.trips.map((t) => (t.id === r.tripId ? { ...t, guideIds: r.guideIds } : t)),
          applications: r.application
            ? p.applications.map((a) => (a.id === r.application!.id ? { ...a, status: r.application!.status } : a))
            : p.applications,
        },
    );
  }

  private flash(msg: string) {
    this.toast.set(msg);
    setTimeout(() => this.toast.set(''), 2500);
  }
}
