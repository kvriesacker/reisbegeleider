import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { httpResource } from '@angular/common/http';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Guide, Palette, ThemeService, initials } from '@reisbegeleider/shared';
import { Icon } from './shared/icon';
import { CurrentGuideService } from './core/current-guide.service';
import { MeStore } from './core/me.store';

const NAV = [
  ['/', 'Start', 'home'],
  ['/gegevens', 'Gegevens', 'user'],
  ['/documenten', 'Documenten', 'doc'],
  ['/ervaring', 'Reiservaring', 'globe'],
  ['/beschikbaarheid', 'Beschikbaarheid', 'cal'],
  ['/aanmelden', 'Aanmelden', 'pen'],
  ['/reizen', 'Mijn reizen', 'map'],
  ['/feedback', 'Feedback', 'star'],
  ['/info', 'Belangrijke info', 'info'],
] as const;

/** Swatches for this site's look; theme keys are shared with the reisbeheer site. */
const PALETTES: Palette[] = [
  { key: 'systeem', label: 'Systeem (automatisch)', swatches: ['#f4f6fa', '#14213a', '#e8792b'] },
  { key: 'licht', label: 'Licht', swatches: ['#f4f6fa', '#14213a', '#e8792b'] },
  { key: 'donker', label: 'Donker', swatches: ['#0f1626', '#18223a', '#e8792b'] },
  { key: 'oceaan', label: 'Oceaan', swatches: ['#eaf4f6', '#0b3a4a', '#2bb3a3'] },
  { key: 'zonsondergang', label: 'Zonsondergang', swatches: ['#fbf2ec', '#3a1e2b', '#e2603b'] },
  { key: 'bos', label: 'Bos', swatches: ['#eef3ec', '#17301f', '#d98e2b'] },
  { key: 'middernacht', label: 'Middernacht', swatches: ['#090c16', '#121828', '#f2b51d'] },
];

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'paletteOpen.set(false)' },
  template: `
    <header class="top">
      <div class="tin">
        <a class="logo" routerLink="/">
          <svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="none" stroke="#fff" stroke-width="2.5" /><path d="M6 23c6-2 9-9 14-9s9 7 14 9" fill="none" stroke="#e8792b" stroke-width="2.5" /><path d="M20 3v6M20 31v6M3 20h6M31 20h6" stroke="#fff" stroke-width="2.5" /></svg>
          Mijn portaal
        </a>
        <div class="me">
          <div class="pal">
            <button aria-label="Thema kiezen" aria-haspopup="true" [attr.aria-expanded]="paletteOpen()" title="Thema" (click)="paletteOpen.set(!paletteOpen())"><app-icon name="palette" /></button>
            @if (paletteOpen()) {
              <div class="palm" role="menu">
                <b>Thema</b>
                @for (p of palettes; track p.key) {
                  <button role="menuitemradio" [attr.aria-checked]="theme.current() === p.key" (click)="pickTheme(p.key)">
                    <span class="sws">@for (c of p.swatches; track $index) {<i [style.background]="c"></i>}</span>{{ p.label }}
                  </button>
                }
              </div>
            }
          </div>
          <!-- Demo until there is a login: view the portal as any guide. -->
          <label class="asw">
            <span>Bekijk als</span>
            <select aria-label="Bekijk het portaal als begeleider (demo)" (change)="current.set(+$any($event.target).value)">
              @for (g of guides(); track g.id) {
                <option [value]="g.id" [selected]="g.id === current.id()">{{ g.name }}</option>
              }
            </select>
          </label>
          <span class="av">{{ initials() }}</span>
        </div>
      </div>
      <nav class="tabsnav">
        @for (n of nav; track n[0]) {
          <a [routerLink]="n[0]" routerLinkActive="on" [routerLinkActiveOptions]="{ exact: n[0] === '/' }"><app-icon [name]="n[2]" />{{ n[1] }}</a>
        }
      </nav>
    </header>
    <main><router-outlet /></main>
  `,
})
export class App {
  protected readonly nav = NAV;
  protected readonly palettes = PALETTES;
  protected readonly theme = inject(ThemeService);
  protected readonly current = inject(CurrentGuideService);
  private readonly store = inject(MeStore);
  protected readonly paletteOpen = signal(false);

  private readonly guidesRes = httpResource<Guide[]>(() => '/api/guides', { defaultValue: [] });
  protected readonly guides = computed(() => (this.guidesRes.hasValue() ? this.guidesRes.value() : []));
  protected readonly initials = computed(() => initials(this.store.me()?.name ?? ''));

  protected pickTheme(key: string) {
    this.theme.set(key);
    this.paletteOpen.set(false);
  }
}
