import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { httpResource } from '@angular/common/http';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { Icon } from './shared/icon';
import { PALETTES, ThemeService } from '@reisbegeleider/shared';
import { Application } from '@reisbegeleider/shared';

interface NavItem {
  path: string;
  label: string;
  icon: string;
  section?: string;
}

const NAV: NavItem[] = [
  { path: '/', label: 'Dashboard', icon: 'dash', section: 'Hoofdmenu' },
  { path: '/reizen', label: 'Reizen', icon: 'trip' },
  { path: '/begeleiders', label: 'Begeleiders', icon: 'users' },
  { path: '/aanmeldingen', label: 'Aanmeldingen', icon: 'inbox' },
  { path: '/planning', label: 'Planning', icon: 'cal' },
  { path: '/documenten', label: 'Documenten', icon: 'file', section: 'Inhoud & communicatie' },
  { path: '/feedback', label: 'Feedback', icon: 'star' },
  { path: '/berichten', label: 'Berichten', icon: 'chat' },
  { path: '/instellingen', label: 'Instellingen', icon: 'cog' },
];

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'paletteOpen.set(false)' },
  template: `
    <div class="app" [class.open]="menuOpen()">
      <aside>
        <div class="brand"><span class="logo">BB</span>Reisbeheer</div>
        <nav>
          @for (n of nav; track n.path) {
            @if (n.section) {
              <div class="navh">{{ n.section }}</div>
            }
            <a [routerLink]="n.path" routerLinkActive="on" [routerLinkActiveOptions]="{ exact: n.path === '/' }">
              <app-icon [name]="n.icon" />{{ n.label }}
              @if (n.path === '/aanmeldingen' && newApplications()) {
                <span class="cnt">{{ newApplications() }}</span>
              }
            </a>
          }
        </nav>
      </aside>
      <div>
        <header>
          <button class="burger" aria-label="Menu openen" (click)="menuOpen.set(!menuOpen())"><app-icon name="menu" /></button>
          <label class="search">
            <app-icon name="search" />
            <input #q placeholder="Zoek reizen…" aria-label="Zoeken" (keydown.enter)="search(q.value)" />
          </label>
          <div class="hicons">
            <div class="pal">
              <button aria-label="Thema kiezen" aria-haspopup="true" [attr.aria-expanded]="paletteOpen()" title="Thema"
                (click)="paletteOpen.set(!paletteOpen())"><app-icon name="palette" /></button>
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
            <div class="me">
              <span class="av" style="background: var(--pri)">JD</span>
              <div><b style="font-size: 14px">Jana Demo</b><small>Planner</small></div>
            </div>
          </div>
        </header>
        <main><router-outlet /></main>
      </div>
    </div>
  `,
})
export class App {
  protected readonly nav = NAV;
  protected readonly palettes = PALETTES;
  protected readonly theme = inject(ThemeService);
  private readonly router = inject(Router);

  protected readonly menuOpen = signal(false);
  protected readonly paletteOpen = signal(false);

  private readonly applications = httpResource<Application[]>(() => '/api/applications');
  protected readonly newApplications = computed(
    () => (this.applications.hasValue() ? this.applications.value() : []).filter((a) => a.status === 'Nieuw').length,
  );

  constructor() {
    this.router.events
      .pipe(filter((e) => e instanceof NavigationEnd))
      .subscribe(() => {
        this.menuOpen.set(false);
        this.applications.reload();
      });
  }

  protected pickTheme(key: string) {
    this.theme.set(key);
    this.paletteOpen.set(false);
  }

  protected search(q: string) {
    this.router.navigate(['/reizen'], { queryParams: { q: q.trim() || null } });
  }
}
