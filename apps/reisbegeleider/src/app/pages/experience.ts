import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { ApiService, errorMessage } from '../core/api.service';
import { MeStore } from '../core/me.store';
import { Banner } from '../shared/banner';

type Field = 'countries' | 'languages' | 'skills';

const COUNTRIES = ['Albanië', 'Argentinië', 'Bhutan', 'Bolivia', 'Bosnië en Herzegovina', 'Canada', 'Chili', 'Costa Rica', 'Cuba', 'Ecuador', 'Egypte', 'Ethiopië', 'Filipijnen', 'Finland', 'Frankrijk', 'Georgië', 'Griekenland', 'Groenland', 'IJsland', 'India', 'Indonesië', 'Ierland', 'Italië', 'Japan', 'Jordanië', 'Kenia', 'Kirgizië', 'Kroatië', 'Madagaskar', 'Marokko', 'Mongolië', 'Montenegro', 'Namibië', 'Nepal', 'Noorwegen', 'Oezbekistan', 'Oman', 'Oostenrijk', 'Peru', 'Portugal', 'Schotland', 'Slovenië', 'Spanje', 'Sri Lanka', 'Tanzania', 'Thailand', 'Turkije', 'Vietnam', 'Zuid-Afrika', 'Zweden', 'Zwitserland'];
const LANGUAGES = ['NL', 'EN', 'FR', 'DE', 'ES', 'IT', 'PT', 'AR'];
const SKILLS = ['Wandelen', 'Meerdaagse trektocht', 'Huttentocht', 'Woestijntrek', 'Hoogtetrektocht (>3000 m)', 'Kaart & kompas', 'Wildkamperen', 'EHBO', 'Kajak', 'Kano', 'Raften', 'Mountainbike', 'Fietsen', 'Klimmen', 'Skiën', 'Duiken', 'Zeilen'];

const TABS: { field: Field; label: string; options: string[] }[] = [
  { field: 'countries', label: 'Landen', options: COUNTRIES },
  { field: 'languages', label: 'Talen', options: LANGUAGES },
  { field: 'skills', label: 'Vaardigheden', options: SKILLS },
];

@Component({
  selector: 'app-experience',
  imports: [Banner],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-banner scene="desert" title="Mijn reiservaring" subtitle="Hoe vollediger, hoe beter we je aan een reis kunnen koppelen die bij je past." />
    <div class="card">
      <div class="subt" role="tablist">
        @for (t of tabs; track t.field) {
          <button role="tab" [attr.aria-selected]="t.field === tab()" [class.on]="t.field === tab()" (click)="tab.set(t.field)">{{ t.label }}<small>{{ selected()[t.field].length }}</small></button>
        }
      </div>
      <div class="chips">
        @for (o of options(); track o) {
          <label class="chip"><input type="checkbox" [checked]="selected()[tab()].includes(o)" (change)="toggle(o)" /><span>{{ o }}</span></label>
        }
      </div>
      @if (error()) {
        <div class="err" role="alert" style="margin-top: 16px">{{ error() }}</div>
      }
      <div class="savebar">
        <span role="status">{{ saving() ? 'Bezig met opslaan…' : dirty() ? 'Niet-opgeslagen wijzigingen' : 'Alles opgeslagen' }}</span>
        <button class="btn" [disabled]="saving() || !store.me()" (click)="save()">Opslaan</button>
      </div>
    </div>
  `,
})
export class ExperiencePage {
  protected readonly store = inject(MeStore);
  private readonly api = inject(ApiService);
  protected readonly tabs = TABS;
  protected readonly tab = signal<Field>('countries');
  protected readonly selected = signal<Record<Field, string[]>>({ countries: [], languages: [], skills: [] });
  protected readonly dirty = signal(false);
  protected readonly saving = signal(false);
  protected readonly error = signal('');

  /** Known options plus anything the guide already had that isn't in the list. */
  protected readonly options = computed(() => {
    const t = TABS.find((x) => x.field === this.tab())!;
    return [...new Set([...t.options, ...this.selected()[t.field]])].sort((a, b) => a.localeCompare(b, 'nl'));
  });

  constructor() {
    effect(() => {
      const me = this.store.me();
      if (!me) return;
      this.selected.set({ countries: [...me.countries], languages: [...me.languages], skills: [...me.skills] });
      this.dirty.set(false);
    });
  }

  protected toggle(o: string) {
    const f = this.tab();
    this.selected.update((s) => ({ ...s, [f]: s[f].includes(o) ? s[f].filter((x) => x !== o) : [...s[f], o] }));
    this.dirty.set(true);
  }

  protected save() {
    const me = this.store.me();
    if (!me) return;
    this.saving.set(true);
    this.error.set('');
    this.api.updateGuide(me.id, this.selected()).subscribe({
      next: () => {
        this.saving.set(false);
        this.store.reload();
      },
      error: (e) => {
        this.saving.set(false);
        this.error.set(errorMessage(e));
      },
    });
  }
}
