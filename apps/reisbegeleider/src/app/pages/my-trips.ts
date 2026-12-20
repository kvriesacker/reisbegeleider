import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { daysUntil, formatDate } from '@reisbegeleider/shared';
import { MeStore } from '../core/me.store';
import { Banner } from '../shared/banner';
import { Scene, sceneFor } from '../shared/scene';

@Component({
  selector: 'app-my-trips',
  imports: [RouterLink, Banner, Scene],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-banner scene="fjord" title="Mijn reizen" subtitle="Alle reizen die je begeleidt." />
    <div class="grid">
      @for (t of store.me()?.trips ?? []; track t.id) {
        <div class="card trip">
          <app-scene [name]="scene(t.destination)" />
          <div class="in">
            <div style="display: flex; gap: 8px; flex-wrap: wrap">
              <span class="bdg" [class.b-ok]="t.status === 'Bevestigd'" [class.b-or]="t.status !== 'Bevestigd'">{{ t.status }}</span>
              <span class="bdg b-sky">{{ t.type }}</span>
            </div>
            <h2>{{ t.name }}</h2>
            <div class="meta">
              <span>Bestemming<b>{{ t.destination }}</b></span>
              <span>Periode<b>{{ fd(t.startDate) }} – {{ fd(t.endDate) }}</b></span>
              <span>Deelnemers<b>{{ t.participants }}/{{ t.capacity }}</b></span>
              @if (days(t.startDate) > 0) {
                <span>Vertrek over<b>{{ days(t.startDate) }} dagen</b></span>
              }
            </div>
            <p class="muted" style="margin: auto 0 0; font-size: 14px">Programma en draaiboek volgen hier binnenkort.</p>
          </div>
        </div>
      } @empty {
        <div class="card soon">
          <h2>Nog geen reizen</h2>
          <p class="muted">Je begeleidt nog geen reizen. Bekijk welke reizen nog iemand zoeken.</p>
          <a class="btn" routerLink="/aanmelden">Naar aanmelden</a>
        </div>
      }
    </div>
  `,
})
export class MyTripsPage {
  protected readonly store = inject(MeStore);
  protected readonly fd = formatDate;
  protected readonly days = (d: string) => daysUntil(d);
  protected readonly scene = sceneFor;
}
