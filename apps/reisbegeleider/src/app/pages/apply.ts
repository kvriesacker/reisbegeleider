import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { httpResource } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Trip, daysUntil, formatDate } from '@reisbegeleider/shared';
import { ApiService, errorMessage } from '../core/api.service';
import { MeStore } from '../core/me.store';
import { Banner } from '../shared/banner';

const STATUS_BADGE: Record<string, string> = {
  Nieuw: 'b-sky',
  'In behandeling': 'b-or',
  Goedgekeurd: 'b-ok',
  Afgewezen: 'b-bad',
};

@Component({
  selector: 'app-apply',
  imports: [FormsModule, Banner],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-banner scene="alps" title="Aanmelden voor reizen" subtitle="Kies de reizen die je wil begeleiden. Het team laat je weten of je aanmelding is goedgekeurd." />
    <div class="grid g2">
      <div class="card">
        <h2 style="margin-bottom: 8px">Komende reizen</h2>
        @if (tripsRes.error()) {
          <div class="err">De reizen konden niet geladen worden.</div>
        }
        @for (t of upcoming(); track t.id) {
          <div class="row" style="flex-wrap: wrap">
            <div style="flex: 1; min-width: 220px">
              <b>{{ t.name }}</b>
              <div class="muted" style="font-size: 14px">{{ t.destination }} · {{ fd(t.startDate) }} – {{ fd(t.endDate) }} · {{ t.participants }}/{{ t.capacity }} deelnemers</div>
              @if (!t.guides.length) {
                <span class="bdg b-or" style="margin-top: 6px">Zoekt een begeleider</span>
              }
            </div>
            @if (statusFor(t.id); as s) {
              <span class="bdg" [class]="badge(s)">{{ s === 'Nieuw' ? 'Aangemeld' : s }}</span>
            } @else if (isMine(t)) {
              <span class="bdg b-ok">Jouw reis</span>
            } @else if (openFor() === t.id) {
              <form style="display: grid; gap: 8px; width: 100%" (ngSubmit)="apply(t)">
                <label class="fld">Waarom ben jij de geschikte begeleider? (optioneel)<textarea name="msg" rows="2" maxlength="1000" [(ngModel)]="message"></textarea></label>
                <div style="display: flex; gap: 8px">
                  <button class="btn" [disabled]="busy()">Aanmelding versturen</button>
                  <button type="button" class="btn s" (click)="openFor.set(null)">Annuleren</button>
                </div>
              </form>
            } @else {
              <button class="btn s" (click)="openFor.set(t.id); message = ''">Aanmelden</button>
            }
          </div>
        } @empty {
          <p class="muted">{{ tripsRes.isLoading() ? 'Laden…' : 'Er zijn momenteel geen komende reizen.' }}</p>
        }
        @if (error()) {
          <div class="err" role="alert" style="margin-top: 12px">{{ error() }}</div>
        }
      </div>
      <div class="card" style="align-self: start">
        <h2 style="margin-bottom: 8px">Mijn aanmeldingen</h2>
        @for (a of store.me()?.applications ?? []; track a.id) {
          <div class="row">
            <div><b>{{ a.trip.name }}</b><div class="muted" style="font-size: 13px">Aangemeld op {{ fd(a.createdAt) }}</div></div>
            <span class="bdg" [class]="badge(a.status)">{{ a.status }}</span>
          </div>
        } @empty {
          <p class="muted">Je hebt je nog nergens voor aangemeld.</p>
        }
      </div>
    </div>
    @if (toast()) {
      <div class="toast" role="status">{{ toast() }}</div>
    }
  `,
})
export class ApplyPage {
  protected readonly store = inject(MeStore);
  private readonly api = inject(ApiService);
  protected readonly tripsRes = httpResource<Trip[]>(() => '/api/trips', { defaultValue: [] });
  protected readonly upcoming = computed(() =>
    (this.tripsRes.hasValue() ? this.tripsRes.value() : []).filter((t) => daysUntil(t.startDate) > 0),
  );
  protected readonly openFor = signal<number | null>(null);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly toast = signal('');
  protected message = '';
  protected readonly fd = formatDate;

  protected statusFor(tripId: number) {
    // Latest application for this trip, if any (a rejected one still shows so the guide knows).
    return this.store.me()?.applications.find((a) => a.trip.id === tripId)?.status;
  }
  protected isMine(t: Trip) {
    return t.guides.some((g) => g.id === this.store.me()?.id);
  }
  protected badge(s: string) {
    return 'bdg ' + (STATUS_BADGE[s] ?? 'b-sky');
  }

  protected apply(t: Trip) {
    const me = this.store.me();
    if (!me) return;
    this.busy.set(true);
    this.error.set('');
    this.api.apply(me.id, t.id, this.message).subscribe({
      next: () => {
        this.busy.set(false);
        this.openFor.set(null);
        this.store.reload();
        this.toast.set(`Je bent aangemeld voor ${t.name}`);
        setTimeout(() => this.toast.set(''), 2400);
      },
      error: (e) => {
        this.busy.set(false);
        this.error.set(errorMessage(e));
      },
    });
  }
}
