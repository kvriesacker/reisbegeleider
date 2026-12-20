import { ChangeDetectionStrategy, Component, ElementRef, computed, input, output, signal, viewChild } from '@angular/core';

/** One country from public/countries.json: name, SVG path (1000×484 projection), relative area. */
export interface MapCountry {
  n: string;
  d: string;
  a: number;
}

const W = 1000;
const H = 484;
type ViewBox = [x: number, y: number, w: number, h: number];

/**
 * Clickable world map: click a country to toggle it, drag to pan, zoom with wheel or buttons.
 * Purely presentational; the parent owns the selection.
 */
@Component({
  selector: 'app-world-map',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div #wrap class="mapw" [class.drag]="dragging()"
      (pointerdown)="down($event)" (pointermove)="move($event)" (pointerup)="up($event)" (pointercancel)="cancel()"
      (pointerleave)="tip.set(null)" (wheel)="wheel($event)">
      <svg [attr.viewBox]="viewBox().join(' ')" role="img" aria-label="Wereldkaart met aangeduide landen">
        @for (c of countries(); track c.n; let i = $index) {
          <path [attr.d]="c.d" [attr.data-i]="i" [class.sel]="selectedSet().has(c.n)"><title>{{ c.n }}</title></path>
        }
      </svg>
      @if (tip(); as t) {
        <div class="mtip" [style.left.px]="t.x" [style.top.px]="t.y">{{ t.text }}</div>
      }
      <div class="zoom">
        <button type="button" aria-label="Inzoomen" (click)="zoom(1.5)">+</button>
        <button type="button" aria-label="Uitzoomen" (click)="zoom(1 / 1.5)">−</button>
        <button type="button" aria-label="Kaart herstellen" style="font-size: 14px" (click)="reset()">⟲</button>
      </div>
    </div>
  `,
})
export class WorldMap {
  readonly countries = input.required<MapCountry[]>();
  readonly selected = input.required<string[]>();
  readonly toggle = output<string>();

  private readonly wrap = viewChild.required<ElementRef<HTMLElement>>('wrap');
  protected readonly selectedSet = computed(() => new Set(this.selected()));
  protected readonly viewBox = signal<ViewBox>([0, 0, W, H]);
  protected readonly dragging = signal(false);
  protected readonly tip = signal<{ x: number; y: number; text: string } | null>(null);
  private drag: { x: number; y: number; vb: ViewBox; moved: boolean } | null = null;

  protected zoom(factor: number, cx = 0.5, cy = 0.5) {
    const [x, y, w0, h0] = this.viewBox();
    const w = Math.min(W, Math.max(W / 12, w0 / factor));
    const h = (w * H) / W;
    this.viewBox.set(this.clamp([x + (w0 - w) * cx, y + (h0 - h) * cy, w, h]));
  }

  protected reset() {
    this.viewBox.set([0, 0, W, H]);
  }

  protected wheel(e: WheelEvent) {
    e.preventDefault();
    const r = this.wrap().nativeElement.getBoundingClientRect();
    this.zoom(e.deltaY < 0 ? 1.25 : 0.8, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
  }

  protected down(e: PointerEvent) {
    if ((e.target as Element).closest('.zoom')) return;
    this.drag = { x: e.clientX, y: e.clientY, vb: this.viewBox(), moved: false };
  }

  protected move(e: PointerEvent) {
    const el = this.wrap().nativeElement;
    const r = el.getBoundingClientRect();
    if (this.drag) {
      const dx = e.clientX - this.drag.x;
      const dy = e.clientY - this.drag.y;
      if (!this.drag.moved && Math.abs(dx) + Math.abs(dy) > 4) {
        this.drag.moved = true;
        this.dragging.set(true);
        el.setPointerCapture?.(e.pointerId);
      }
      if (this.drag.moved) {
        const [x, y, w, h] = this.drag.vb;
        this.viewBox.set(this.clamp([x - (dx * w) / r.width, y - (dy * h) / r.height, w, h]));
        this.tip.set(null);
        return;
      }
    }
    const i = this.indexAt(e.target);
    if (i === null) return this.tip.set(null);
    const c = this.countries()[i];
    this.tip.set({ x: e.clientX - r.left, y: e.clientY - r.top, text: c.n + (this.selectedSet().has(c.n) ? ' ✓' : '') });
  }

  protected up(e: PointerEvent) {
    const d = this.drag;
    this.drag = null;
    this.dragging.set(false);
    if (!d || d.moved) return;
    const i = this.indexAt(document.elementFromPoint(e.clientX, e.clientY));
    if (i !== null) this.toggle.emit(this.countries()[i].n);
  }

  protected cancel() {
    this.drag = null;
    this.dragging.set(false);
  }

  private indexAt(target: EventTarget | null): number | null {
    const p = (target as Element | null)?.closest?.('path[data-i]');
    return p ? Number(p.getAttribute('data-i')) : null;
  }

  /** Keep at least 70% of the map in view. */
  private clamp([x, y, w, h]: ViewBox): ViewBox {
    return [Math.max(-w * 0.3, Math.min(W - w * 0.7, x)), Math.max(-h * 0.3, Math.min(H - h * 0.7, y)), w, h];
  }
}

/** Share of the world's land area covered by the selected countries, e.g. "4%" or "0.3%". */
export function worldShare(countries: MapCountry[], selected: string[]): string {
  const total = countries.reduce((s, c) => s + c.a, 0);
  if (!total) return '–';
  const set = new Set(selected);
  const part = countries.filter((c) => set.has(c.n)).reduce((s, c) => s + c.a, 0) / total;
  return (part * 100).toFixed(part < 0.1 ? 1 : 0).replace('.', ',') + '%';
}
