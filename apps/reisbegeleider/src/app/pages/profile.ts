import { ChangeDetectionStrategy, Component, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { GuideUpdate } from '@reisbegeleider/shared';
import { ApiService, errorMessage } from '../core/api.service';
import { MeStore } from '../core/me.store';
import { Banner } from '../shared/banner';

type Form = Required<Pick<GuideUpdate, 'name' | 'email' | 'phone' | 'address' | 'birthDate' | 'shirtSize' | 'emergencyName' | 'emergencyPhone'>>;

@Component({
  selector: 'app-profile',
  imports: [FormsModule, Banner],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-banner scene="alps" title="Persoonlijke gegevens" subtitle="Zorg dat deze gegevens kloppen, zodat we je snel kunnen bereiken als het nodig is." />
    @if (form(); as f) {
      <form class="card" (ngSubmit)="save()" (input)="dirty.set(true)" (change)="dirty.set(true)">
        <div class="sec">
          <div><h3>Wie ben je</h3><p>Zoals op je identiteitsbewijs.</p></div>
          <div class="form">
            <label class="fld w2">Volledige naam<input name="name" required [(ngModel)]="f.name" /></label>
            <label class="fld">Geboortedatum<input name="birthDate" type="date" [(ngModel)]="f.birthDate" /></label>
          </div>
        </div>
        <div class="sec">
          <div><h3>Contact</h3><p>Hier bereiken we je voor en tijdens een reis.</p></div>
          <div class="form">
            <label class="fld">Telefoonnummer<input name="phone" type="tel" [(ngModel)]="f.phone" /></label>
            <label class="fld">E-mail<input name="email" type="email" required [(ngModel)]="f.email" /></label>
          </div>
        </div>
        <div class="sec">
          <div><h3>Adres</h3><p>Nodig voor verzekeringen en de vrijwilligersovereenkomst.</p></div>
          <div class="form"><label class="fld w2">Adres<input name="address" [(ngModel)]="f.address" placeholder="Straat nr, postcode gemeente" /></label></div>
        </div>
        <div class="sec">
          <div><h3>Noodcontact</h3><p>Wie bellen we als er onderweg iets met jou gebeurt?</p></div>
          <div class="form">
            <label class="fld">Naam<input name="emergencyName" [(ngModel)]="f.emergencyName" /></label>
            <label class="fld">Telefoonnummer<input name="emergencyPhone" type="tel" [(ngModel)]="f.emergencyPhone" /></label>
          </div>
        </div>
        <div class="sec">
          <div><h3>Kledingmaat</h3><p>Voor je begeleidersjas en T-shirt.</p></div>
          <div class="sizes" role="radiogroup" aria-label="Kledingmaat">
            @for (s of sizes; track s) {
              <label><input type="radio" name="shirtSize" [value]="s" [(ngModel)]="f.shirtSize" /><span>{{ s }}</span></label>
            }
          </div>
        </div>
        @if (error()) {
          <div class="err" role="alert">{{ error() }}</div>
        }
        <div class="savebar">
          <span role="status">{{ saving() ? 'Bezig met opslaan…' : dirty() ? 'Niet-opgeslagen wijzigingen' : 'Alles opgeslagen' }}</span>
          <button class="btn" [disabled]="saving()">Gegevens opslaan</button>
        </div>
      </form>
    } @else {
      <p class="muted">Laden…</p>
    }
  `,
})
export class ProfilePage {
  private readonly store = inject(MeStore);
  private readonly api = inject(ApiService);
  protected readonly sizes = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
  protected readonly form = signal<Form | null>(null);
  protected readonly dirty = signal(false);
  protected readonly saving = signal(false);
  protected readonly error = signal('');

  constructor() {
    // (Re)fill the form whenever the loaded profile changes (e.g. another guide picked in the header).
    effect(() => {
      const me = this.store.me();
      if (!me) return;
      this.form.set({
        name: me.name,
        email: me.email,
        phone: me.phone ?? '',
        address: me.address ?? '',
        birthDate: me.birthDate?.slice(0, 10) ?? '',
        shirtSize: me.shirtSize ?? '',
        emergencyName: me.emergencyName ?? '',
        emergencyPhone: me.emergencyPhone ?? '',
      });
      this.dirty.set(false);
      this.error.set('');
    });
  }

  protected save() {
    const me = this.store.me();
    const f = this.form();
    if (!me || !f) return;
    this.saving.set(true);
    this.error.set('');
    this.api.updateGuide(me.id, { ...f, shirtSize: f.shirtSize || null }).subscribe({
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
