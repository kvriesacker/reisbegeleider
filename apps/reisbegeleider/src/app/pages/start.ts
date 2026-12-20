import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { formatDate } from '@reisbegeleider/shared';
import { MeStore } from '../core/me.store';
import { profileChecks, profilePercent } from '../core/profile';
import { Icon } from '../shared/icon';
import { Scene, sceneFor } from '../shared/scene';

const TILES = [
  ['/gegevens', 'Persoonlijke gegevens', 'Basisinfo, adres en noodcontact up-to-date houden.', 'user', 'var(--skyb)', 'var(--sky)'],
  ['/documenten', 'Persoonlijke documenten', 'Paspoort, rijbewijs en medische fiche opladen.', 'doc', 'var(--orb)', 'var(--or)'],
  ['/ervaring', 'Reiservaring', 'Landen, talen en sportieve vaardigheden.', 'globe', 'var(--okb)', 'var(--ok)'],
  ['/beschikbaarheid', 'Beschikbaarheid', 'Geef door wanneer je níet kan.', 'cal', 'var(--badb)', 'var(--bad)'],
  ['/reizen', 'Mijn reizen', 'Programma en praktische info.', 'map', 'var(--skyb)', 'var(--sky)'],
  ['/aanmelden', 'Aanmelden', 'Kies de reizen die je wil begeleiden.', 'pen', 'var(--orb)', 'var(--or)'],
] as const;

@Component({
  selector: 'app-start',
  imports: [RouterLink, Icon, Scene],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (store.resource.error()) {
      <div class="err">Je profiel kon niet geladen worden. Probeer het later opnieuw.</div>
    }
    @if (store.me(); as me) {
      @if (next(); as t) {
        <section class="ph hero">
          <app-scene [name]="scene(t.destination)" />
          <div class="in">
            <span class="bdg b-or">Je volgende reis</span>
            <h1 style="margin-top: 10px">Hoi {{ store.firstName() }}, nog even en je vertrekt naar {{ t.destination }}</h1>
            <p>{{ t.name }} · {{ fd(t.startDate) }} – {{ fd(t.endDate) }} · {{ t.participants }} deelnemers</p>
            <div class="cd">
              @for (u of countdown(); track u.label) {
                <div><b>{{ u.value }}</b>{{ u.label }}</div>
              }
            </div>
            <a class="btn" style="margin-top: 18px" routerLink="/reizen">Bekijk je reis</a>
          </div>
        </section>
      } @else {
        <section class="ph hero">
          <app-scene name="islands" />
          <div class="in">
            <h1>Hoi {{ store.firstName() }}, welkom op jouw portaal</h1>
            <p>Je hebt nog geen bevestigde reis. Bekijk welke reizen nog een begeleider zoeken.</p>
            <a class="btn" style="margin-top: 18px" routerLink="/aanmelden">Naar aanmelden</a>
          </div>
        </section>
      }

      <div class="grid g2 mb20">
        <div class="card">
          <div style="display: flex; gap: 20px; align-items: center; flex-wrap: wrap">
            <div class="ring" [style.background]="ring()"><span>{{ percent() }}%</span></div>
            <div style="flex: 1">
              <h2>Jouw profiel</h2>
              <p class="muted" style="margin: 6px 0 0">Hoe vollediger je profiel, hoe makkelijker we je aan de juiste reizen koppelen.</p>
            </div>
          </div>
          <div class="todo">
            @for (c of checks(); track c.label) {
              <a [routerLink]="c.link"><span class="ck" [class.y]="c.done" [class.n]="!c.done">{{ c.done ? '✓' : '' }}</span>{{ c.label }}<span class="go">{{ c.done ? 'Aanpassen' : 'Aanvullen' }} →</span></a>
            }
          </div>
        </div>
        <div class="card" style="background: var(--night); color: #fff; align-self: start">
          <span class="bdg b-or">Aanmelden</span>
          <h2 style="margin: 12px 0 6px">Reizen zoeken een begeleider</h2>
          <p style="opacity: 0.85; margin: 0 0 14px">
            @if (openApplications()) {
              Je hebt {{ openApplications() }} aanmelding(en) in behandeling.
            } @else {
              Meld je aan voor de reizen die je wil begeleiden.
            }
          </p>
          <a class="btn w" routerLink="/aanmelden">Naar de reizen</a>
        </div>
      </div>

      <div class="grid g3 mb20">
        @for (t of tiles; track t[0]) {
          <a class="card tile" [routerLink]="t[0]">
            <span class="ic" [style.background]="t[4]" [style.color]="t[5]"><app-icon [name]="t[3]" /></span>
            <h3>{{ t[1] }}</h3>
            <p class="muted">{{ t[2] }}</p>
          </a>
        }
      </div>

      <div class="card">
        <h2 style="margin-bottom: 6px">We staan altijd voor je klaar</h2>
        <p class="muted" style="margin: 0 0 16px">Vragen over je reis of je profiel? Neem contact op met het team reisbegeleiders.</p>
        <div class="contact">
          <div><b>E-mail</b>team&#64;voorbeeld.be</div>
          <div><b>WhatsApp</b>+32 400 00 00 00</div>
        </div>
      </div>
    } @else if (!store.resource.error()) {
      <p class="muted">Laden…</p>
    }
  `,
})
export class StartPage {
  protected readonly store = inject(MeStore);
  protected readonly tiles = TILES;
  protected readonly fd = formatDate;
  protected readonly scene = sceneFor;

  private readonly now = signal(Date.now());
  constructor() {
    const t = setInterval(() => this.now.set(Date.now()), 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(t));
  }

  protected readonly next = computed(() =>
    this.store.me()?.trips.find((t) => new Date(t.startDate.slice(0, 10) + 'T00:00').getTime() > this.now()),
  );
  protected readonly countdown = computed(() => {
    const t = this.next();
    if (!t) return [];
    let s = Math.max(0, Math.floor((new Date(t.startDate.slice(0, 10) + 'T00:00').getTime() - this.now()) / 1000));
    const d = Math.floor(s / 86400); s -= d * 86400;
    const h = Math.floor(s / 3600); s -= h * 3600;
    const m = Math.floor(s / 60); s -= m * 60;
    return [{ value: d, label: 'dagen' }, { value: h, label: 'uren' }, { value: m, label: 'minuten' }, { value: s, label: 'seconden' }];
  });
  protected readonly checks = computed(() => (this.store.me() ? profileChecks(this.store.me()!) : []));
  protected readonly percent = computed(() => (this.store.me() ? profilePercent(this.store.me()!) : 0));
  protected readonly ring = computed(() => `conic-gradient(var(--or) ${this.percent()}%, var(--line) 0)`);
  protected readonly openApplications = computed(
    () => this.store.me()?.applications.filter((a) => a.status === 'Nieuw' || a.status === 'In behandeling').length ?? 0,
  );
}
