import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { httpResource } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { APPLICATION_STATUSES, Application, ApplicationStatus } from '@reisbegeleider/shared';
import { Avatar } from '../shared/avatar';
import { PageHeader } from '../shared/page-header';
import { formatDate } from '@reisbegeleider/shared';

@Component({
  selector: 'app-applications',
  imports: [RouterLink, Avatar, PageHeader],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Aanmeldingen" />
    <p class="muted" style="margin-top: -8px">Verplaats een aanmelding met de knoppen op de kaart. Wijzigingen worden opgeslagen.</p>
    @if (res.error()) {
      <div class="err">De aanmeldingen konden niet geladen worden.</div>
    }
    <div class="kan">
      @for (col of columns(); track col.status; let ci = $index) {
        <div class="col">
          <h2>{{ col.status }}<span class="bdg b-pri">{{ col.items.length }}</span></h2>
          @for (a of col.items; track a.id) {
            <div class="kc">
              <div class="who" style="margin-bottom: 8px"><app-avatar [id]="a.guide.id" [name]="a.guide.name" [size]="32" /><span><b>{{ a.guide.name }}</b><small>{{ fd(a.createdAt) }}</small></span></div>
              <a [routerLink]="['/reizen', a.trip.id]">{{ a.trip.name }}</a> · {{ fd(a.trip.startDate) }}
              <p class="muted" style="margin: 6px 0 10px">{{ a.message }}</p>
              <div class="tools">
                @if (ci > 0) {
                  <button class="btn g sm" [disabled]="busy() === a.id" (click)="move(a, statuses[ci - 1])" aria-label="Terug">←</button>
                }
                @if (ci < 2) {
                  <button class="btn l sm" [disabled]="busy() === a.id" (click)="move(a, statuses[ci + 1])">{{ ci === 1 ? 'Goedkeuren' : 'Behandelen' }} →</button>
                  <button class="btn g sm" style="color: var(--bad)" [disabled]="busy() === a.id" (click)="move(a, 'Afgewezen')">Afwijzen</button>
                }
              </div>
            </div>
          } @empty {
            <p class="muted" style="padding: 8px">Leeg</p>
          }
        </div>
      }
    </div>
    @if (toast()) {
      <div class="toast" role="status">{{ toast() }}</div>
    }
  `,
})
export class ApplicationsPage {
  private readonly api = inject(ApiService);
  protected readonly statuses = APPLICATION_STATUSES;
  protected readonly res = httpResource<Application[]>(() => '/api/applications', { defaultValue: [] });
  protected readonly busy = signal<number | null>(null);
  protected readonly toast = signal('');
  protected readonly fd = formatDate;

  protected readonly columns = computed(() => {
    const all = this.res.hasValue() ? this.res.value() : [];
    return APPLICATION_STATUSES.map((status) => ({ status, items: all.filter((a) => a.status === status) }));
  });

  protected move(a: Application, status: ApplicationStatus) {
    this.busy.set(a.id);
    this.api.setApplicationStatus(a.id, status).subscribe({
      next: (updated) => {
        this.res.update((list) => (list ?? []).map((x) => (x.id === updated.id ? updated : x)));
        this.flash(`Verplaatst naar “${status}”`);
        this.busy.set(null);
      },
      error: () => {
        this.flash('Opslaan mislukt, probeer opnieuw');
        this.busy.set(null);
      },
    });
  }

  private flash(msg: string) {
    this.toast.set(msg);
    setTimeout(() => this.toast.set(''), 2200);
  }
}
