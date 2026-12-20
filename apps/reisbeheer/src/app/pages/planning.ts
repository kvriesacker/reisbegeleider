import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { httpResource } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { AssignmentResult, Planning, PlanningApplication, PlanningTrip, badgeClass, formatDate } from '@reisbegeleider/shared';
import { ApiService } from '../core/api.service';
import { Avatar } from '../shared/avatar';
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

const day = (iso: string) => iso.slice(0, 10);
const overlaps = (a: PlanningTrip, b: PlanningTrip) =>
  day(a.startDate) <= day(b.endDate) && day(b.startDate) <= day(a.endDate);

/** Planning grid: trips by date (rows) × guides (columns). A guide can only be selected for trips they applied for. */
@Component({
  selector: 'app-planning',
  imports: [RouterLink, Avatar, PageHeader],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Planning">
      <input placeholder="Zoek reis of bestemming" aria-label="Zoek reis" (input)="query.set($any($event.target).value)" />
      <label class="chk">
        <input type="checkbox" [checked]="upcoming()" (change)="upcoming.set($any($event.target).checked)" />
        Enkel komende reizen
      </label>
    </app-page-header>
    @if (res.error()) {
      <div class="err">De planning kon niet geladen worden.</div>
    }
    <div class="card">
      <div class="ch">
        <div class="leg row-leg">
          <div><i style="background: var(--pri)"></i>Gekozen</div>
          <div><i style="border: 1px dashed var(--pri)"></i>Kandidaat: klik om te kiezen</div>
          <div><i style="background: var(--line)"></i>Geen kandidaat</div>
        </div>
        <span class="muted">{{ rows().length }} reizen · {{ unstaffed() }} zonder begeleider</span>
      </div>
      <div class="pl-wrap" role="region" aria-label="Planningsrooster" tabindex="0">
        <table class="pl">
          <thead>
            <tr>
              <th class="pl-corner" scope="col">Reis</th>
              @for (g of guides(); track g.id) {
                <th scope="col">
                  <a class="pl-guide" [routerLink]="['/begeleiders', g.id]" [title]="g.status">
                    <app-avatar [id]="g.id" [name]="g.name" [size]="30" /><span>{{ g.name }}</span>
                  </a>
                </th>
              }
            </tr>
          </thead>
          <tbody>
            @for (r of rows(); track r.trip.id) {
              <tr>
                <th scope="row" class="pl-trip" [class.pl-need]="!r.trip.guideIds.length">
                  <a [routerLink]="['/reizen', r.trip.id]"><b>{{ r.trip.name }}</b></a>
                  <small>{{ fd(r.trip.startDate) }} – {{ fd(r.trip.endDate) }} · {{ r.trip.destination }}</small>
                  <span [class]="badge(r.trip.status)">{{ r.trip.status }}</span>
                </th>
                @for (c of r.cells; track c.guideId) {
                  <td>
                    @switch (c.kind) {
                      @case ('selected') {
                        <button class="pl-btn on" aria-pressed="true" [disabled]="busy() === key(r.trip.id, c.guideId)"
                          [attr.aria-label]="c.guideName + ' gekozen voor ' + r.trip.name + '. Klik om te verwijderen.'"
                          (click)="toggle(r.trip, c, false)">✓ Gekozen</button>
                      }
                      @case ('candidate') {
                        <button class="pl-btn" aria-pressed="false" [disabled]="busy() === key(r.trip.id, c.guideId)"
                          [title]="'Aanmelding: ' + c.status"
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
              </tr>
            } @empty {
              <tr><td [attr.colspan]="guides().length + 1" class="empty">{{ res.isLoading() ? 'Laden…' : 'Geen reizen gevonden' }}</td></tr>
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

  protected readonly query = signal('');
  protected readonly upcoming = signal(true);
  protected readonly busy = signal<string | null>(null);
  protected readonly toast = signal('');
  protected readonly fd = formatDate;
  protected readonly badge = badgeClass;
  protected readonly key = (tripId: number, guideId: number) => `${tripId}-${guideId}`;

  protected readonly guides = computed(() => this.data()?.guides ?? []);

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

  protected readonly rows = computed(() => {
    const data = this.data();
    if (!data) return [];
    const q = this.query().trim().toLowerCase();
    const today = new Date().toISOString().slice(0, 10);
    const apps = this.applications();
    const tripsOf = new Map<number, PlanningTrip[]>();
    for (const t of data.trips) for (const g of t.guideIds) tripsOf.set(g, [...(tripsOf.get(g) ?? []), t]);

    return data.trips
      .filter((t) => (!this.upcoming() || day(t.endDate) >= today) && (!q || `${t.name} ${t.destination}`.toLowerCase().includes(q)))
      .map((trip) => ({
        trip,
        cells: data.guides.map((g): Cell => {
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

  protected readonly unstaffed = computed(() => this.rows().filter((r) => !r.trip.guideIds.length).length);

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
    this.res.update((p) =>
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
