import { ChangeDetectionStrategy, Component, input, numberAttribute } from '@angular/core';
import { httpResource } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { GuideDetail } from '@reisbegeleider/shared';
import { Avatar } from '../shared/avatar';
import { Icon } from '../shared/icon';
import { PageHeader } from '../shared/page-header';
import { badgeClass, formatDate } from '@reisbegeleider/shared';

@Component({
  selector: 'app-guide-detail',
  imports: [RouterLink, Avatar, Icon, PageHeader],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (res.error()) {
      <app-page-header title="Begeleider niet gevonden" crumb="Begeleiders" />
      <div class="err">Deze begeleider bestaat niet of kon niet geladen worden. <a routerLink="/begeleiders">Terug</a></div>
    } @else if (res.hasValue()) {
      @let g = res.value();
      <app-page-header [title]="g.name" [crumb]="'Begeleiders / ' + g.name" />
      <div class="card mb20">
        <div class="prof">
          <app-avatar [id]="g.id" [name]="g.name" [size]="76" />
          <div style="flex: 1"><h1>{{ g.name }}</h1><p class="muted" style="margin: 4px 0">{{ g.address }}</p><span [class]="badge(g.status)">{{ g.status }}</span></div>
          <div class="count">
            <div style="background: var(--bg)"><b>{{ g.tripsLed }}</b>reizen</div>
            <div style="background: var(--bg)"><b>{{ g.rating ? g.rating.toFixed(1) : '—' }}</b>score</div>
            <div style="background: var(--bg)"><b>{{ g.languages.length }}</b>talen</div>
          </div>
        </div>
      </div>
      <div class="grid g2">
        <div class="card">
          <h2 style="margin-bottom: 12px">Gegevens</h2>
          <dl class="kv">
            <dt>E-mail</dt><dd>{{ g.email }}</dd>
            <dt>Telefoon</dt><dd>{{ g.phone }}</dd>
            <dt>Landen</dt><dd>{{ g.countries.join(', ') }}</dd>
            <dt>Talen</dt><dd>{{ g.languages.join(', ') }}</dd>
            <dt>Vaardigheden</dt><dd>@for (s of g.skills; track s) {<span class="bdg b-pri">{{ s }}</span> }</dd>
            <dt>Documenten</dt><dd>{{ g.docsComplete }}/4 opgeladen</dd>
          </dl>
        </div>
        <div class="card">
          <h2 style="margin-bottom: 12px">Toegewezen reizen</h2>
          <div class="list">
            @for (t of g.trips; track t.id) {
              <a class="li" [routerLink]="['/reizen', t.id]">
                <span class="ic" style="background: var(--pri2); color: var(--pri); width: 42px; height: 42px"><app-icon name="trip" /></span>
                <div><b style="font-size: 14px">{{ t.name }}</b><p>{{ fd(t.startDate) }} · {{ t.destination }}</p></div>
              </a>
            } @empty {
              <p class="muted">Geen reizen toegewezen.</p>
            }
          </div>
        </div>
      </div>
    } @else {
      <div class="card">Laden…</div>
    }
  `,
})
export class GuideDetailPage {
  readonly id = input.required({ transform: numberAttribute });
  protected readonly res = httpResource<GuideDetail>(() => `/api/guides/${this.id()}`);
  protected readonly fd = formatDate;
  protected readonly badge = badgeClass;
}
