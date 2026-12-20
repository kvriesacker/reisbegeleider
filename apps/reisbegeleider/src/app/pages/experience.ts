import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { httpResource } from '@angular/common/http';
import { ApiService, errorMessage } from '../core/api.service';
import { MeStore } from '../core/me.store';
import { Banner } from '../shared/banner';
import { Icon } from '../shared/icon';
import { MapCountry, WorldMap, worldShare } from '../shared/world-map';

type Field = 'countries' | 'languages' | 'skills';

const COUNTRIES = ['Albanië', 'Argentinië', 'Bhutan', 'Bolivia', 'Bosnië en Herzegovina', 'Canada', 'Chili', 'Costa Rica', 'Cuba', 'Ecuador', 'Egypte', 'Ethiopië', 'Filipijnen', 'Finland', 'Frankrijk', 'Georgië', 'Griekenland', 'Groenland', 'IJsland', 'India', 'Indonesië', 'Ierland', 'Italië', 'Japan', 'Jordanië', 'Kenia', 'Kirgizië', 'Kroatië', 'Madagaskar', 'Marokko', 'Mongolië', 'Montenegro', 'Namibië', 'Nepal', 'Noorwegen', 'Oezbekistan', 'Oman', 'Oostenrijk', 'Peru', 'Portugal', 'Schotland', 'Slovenië', 'Spanje', 'Sri Lanka', 'Tanzania', 'Thailand', 'Turkije', 'Vietnam', 'Zuid-Afrika', 'Zweden', 'Zwitserland'];
/** Regions that aren't a country on the map but guides do want to mark. */
const REGIONS = ['Azoren', 'Canarische Eilanden', 'Corsica', 'Lapland', 'Lofoten', 'Madeira', 'Schotland', 'Spitsbergen', 'Tenerife'];
const LANGUAGES = ['NL', 'EN', 'FR', 'DE', 'ES', 'IT', 'PT', 'AR'];
const SKILLS = ['Wandelen', 'Meerdaagse trektocht', 'Huttentocht', 'Woestijntrek', 'Hoogtetrektocht (>3000 m)', 'Kaart & kompas', 'Wildkamperen', 'EHBO', 'Kajak', 'Kano', 'Raften', 'Mountainbike', 'Fietsen', 'Klimmen', 'Skiën', 'Duiken', 'Zeilen'];

const TABS: { field: Field; label: string; options: string[] }[] = [
  { field: 'countries', label: 'Landen', options: COUNTRIES },
  { field: 'languages', label: 'Talen', options: LANGUAGES },
  { field: 'skills', label: 'Vaardigheden', options: SKILLS },
];

@Component({
  selector: 'app-experience',
  imports: [Banner, Icon, WorldMap],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-banner scene="desert" title="Mijn reiservaring" subtitle="Hoe vollediger, hoe beter we je aan een reis kunnen koppelen die bij je past." />
    <div class="card">
      <div class="subt" role="tablist">
        @for (t of tabs; track t.field) {
          <button role="tab" [attr.aria-selected]="t.field === tab()" [class.on]="t.field === tab()" (click)="tab.set(t.field)">{{ t.label }}<small>{{ selected()[t.field].length }}</small></button>
        }
      </div>
      @if (tab() === 'countries') {
        <div class="mapbar">
          <div class="vw" role="tablist" aria-label="Weergave">
            <button role="tab" [attr.aria-selected]="view() === 'kaart'" [class.on]="view() === 'kaart'" (click)="view.set('kaart')"><app-icon name="map" />Kaart</button>
            <button role="tab" [attr.aria-selected]="view() === 'lijst'" [class.on]="view() === 'lijst'" (click)="view.set('lijst')"><app-icon name="doc" />Lijst</button>
          </div>
          <div class="mstat">
            <div><b>{{ selected().countries.length }}</b><span>landen en regio's</span></div>
            <div><b>{{ share() }}</b><span>van het wereldoppervlak</span></div>
          </div>
        </div>
        @if (view() === 'kaart') {
          @if (mapCountries().length) {
            <app-world-map [countries]="mapCountries()" [selected]="selected().countries" (toggle)="toggle($event, 'countries')" />
          } @else if (mapRes.error()) {
            <p class="err">De kaart kon niet laden. Gebruik de lijstweergave.</p>
          } @else {
            <p class="muted" style="padding: 60px; text-align: center">Kaart laden…</p>
          }
          <p class="mhint">Klik op een land om het aan te duiden. Sleep om te verschuiven, zoom met de knoppen of je scrollwiel. Kleine eilanden en regio's vind je in de lijst.</p>
          <div class="selc">
            @for (c of sortedCountries(); track c) {
              <button type="button" [attr.aria-label]="c + ' verwijderen'" (click)="toggle(c, 'countries')">{{ c }}</button>
            } @empty {
              <span class="muted" style="font-size: 14px">Nog geen landen aangeduid.</span>
            }
          </div>
        } @else {
          <label class="fld" style="margin-bottom: 14px; max-width: 360px">Zoek een land<input placeholder="Bv. Peru" (input)="search.set($any($event.target).value)" /></label>
          <div class="chips">
            @for (o of options(); track o) {
              <label class="chip"><input type="checkbox" [checked]="selected().countries.includes(o)" (change)="toggle(o)" /><span>{{ o }}</span></label>
            }
          </div>
          <p class="grp">Regio's</p>
          <div class="chips">
            @for (o of regions(); track o) {
              <label class="chip"><input type="checkbox" [checked]="selected().countries.includes(o)" (change)="toggle(o)" /><span>{{ o }}</span></label>
            }
          </div>
        }
      } @else {
        <div class="chips">
          @for (o of options(); track o) {
            <label class="chip"><input type="checkbox" [checked]="selected()[tab()].includes(o)" (change)="toggle(o)" /><span>{{ o }}</span></label>
          }
        </div>
      }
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

  protected readonly view = signal<'kaart' | 'lijst'>('kaart');
  protected readonly search = signal('');

  /** Map shapes, loaded once (static file in public/). */
  protected readonly mapRes = httpResource<MapCountry[]>(() => '/countries.json');
  protected readonly mapCountries = computed(() => (this.mapRes.hasValue() ? this.mapRes.value() ?? [] : []));
  protected readonly share = computed(() => worldShare(this.mapCountries(), this.selected().countries));
  protected readonly sortedCountries = computed(() => [...this.selected().countries].sort((a, b) => a.localeCompare(b, 'nl')));

  /** Known options plus anything the guide already had that isn't in the list. */
  protected readonly options = computed(() => {
    const f = this.tab();
    let base = TABS.find((x) => x.field === f)!.options;
    let extra = this.selected()[f];
    if (f === 'countries') {
      if (this.mapCountries().length) base = this.mapCountries().map((c) => c.n);
      extra = extra.filter((x) => !REGIONS.includes(x));
    }
    const q = f === 'countries' ? this.search().trim().toLowerCase() : '';
    return [...new Set([...base, ...extra])]
      .filter((o) => !q || o.toLowerCase().includes(q))
      .sort((a, b) => a.localeCompare(b, 'nl'));
  });
  protected readonly regions = computed(() => {
    const q = this.search().trim().toLowerCase();
    return REGIONS.filter((o) => !q || o.toLowerCase().includes(q));
  });

  constructor() {
    effect(() => {
      const me = this.store.me();
      if (!me) return;
      this.selected.set({ countries: [...me.countries], languages: [...me.languages], skills: [...me.skills] });
      this.dirty.set(false);
    });
  }

  protected toggle(o: string, field: Field = this.tab()) {
    const f = field;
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
