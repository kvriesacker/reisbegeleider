import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';

type Layer = [color: string, path: string];
interface SceneDef {
  sky: [string, string];
  sun: [color: string, x: number, y: number];
  layers: Layer[];
  snow?: string;
  trees?: boolean;
}

const SCENES: Record<string, SceneDef> = {
  alps: { sky: ['#1b3a6b', '#f0a35e'], sun: ['#ffd59a', 780, 150], layers: [['#5a6f9a', 'M0 250 L120 150 L200 210 L330 90 L450 200 L560 120 L700 220 L820 110 L1000 230 L1000 400 L0 400Z'], ['#34496f', 'M0 300 L150 220 L260 280 L400 190 L520 270 L660 200 L800 280 L1000 210 L1000 400 L0 400Z'], ['#1c2b47', 'M0 340 L200 300 L360 340 L520 305 L700 345 L860 310 L1000 335 L1000 400 L0 400Z']], snow: 'M330 90 L360 118 L345 115 L330 128 L315 112 L300 116Z M820 110 L848 136 L832 132 L820 145 L806 130 L792 134Z' },
  tuscany: { sky: ['#f6b36b', '#fbe3b8'], sun: ['#fff3d6', 260, 120], layers: [['#a9b86a', 'M0 260 Q200 200 400 250 T800 230 T1000 240 L1000 400 L0 400Z'], ['#7f9450', 'M0 300 Q250 250 500 300 T1000 285 L1000 400 L0 400Z'], ['#556b34', 'M0 350 Q300 315 600 345 T1000 335 L1000 400 L0 400Z']], trees: true },
  desert: { sky: ['#e7743b', '#f8c77a'], sun: ['#fff0c8', 700, 140], layers: [['#d9955a', 'M0 270 Q250 210 500 260 T1000 250 L1000 400 L0 400Z'], ['#c27841', 'M0 310 Q300 260 650 310 T1000 300 L1000 400 L0 400Z'], ['#9c5a2e', 'M0 355 Q350 320 700 355 T1000 350 L1000 400 L0 400Z']] },
  fjord: { sky: ['#203a5c', '#7fb6d9'], sun: ['#e9f4ff', 640, 110], layers: [['#3d5a78', 'M0 120 L140 230 L0 260Z M1000 100 L820 240 L1000 270Z'], ['#2a4260', 'M0 200 L230 300 L0 330Z M1000 190 L760 305 L1000 330Z'], ['#4f86b4', 'M0 300 L1000 300 L1000 400 L0 400Z']] },
  islands: { sky: ['#2f8fd0', '#bde3f7'], sun: ['#fffbe8', 820, 110], layers: [['#2c7fb8', 'M0 270 L1000 270 L1000 400 L0 400Z'], ['#e9dcb6', 'M180 272 Q260 220 360 272Z M620 272 Q700 235 760 272Z'], ['#1d6aa0', 'M0 330 Q250 315 500 330 T1000 325 L1000 400 L0 400Z']] },
};

const BY_DESTINATION: Record<string, string> = {
  Italië: 'tuscany', Spanje: 'tuscany', Frankrijk: 'tuscany', Portugal: 'tuscany',
  Marokko: 'desert', Jordanië: 'desert', Egypte: 'desert', Oman: 'desert', Peru: 'desert',
  Noorwegen: 'fjord', IJsland: 'fjord', Schotland: 'fjord', Ierland: 'fjord', Zweden: 'fjord',
  Griekenland: 'islands', Kroatië: 'islands',
};

/** Picks an illustration for a destination country. */
export function sceneFor(destination: string): string {
  return BY_DESTINATION[destination] ?? 'alps';
}

let uid = 0;

/** Illustrated landscape banner (inline SVG, static shapes only). */
@Component({
  selector: 'app-scene',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="bg" [innerHTML]="svg()"></div>`,
  styles: `:host{display:block} .bg{position:absolute;inset:0} .bg ::ng-deep svg{width:100%;height:100%;display:block}`,
})
export class Scene {
  readonly name = input('alps');
  private readonly sanitizer = inject(DomSanitizer);
  private readonly id = `sc${uid++}`;

  protected readonly svg = computed(() => {
    const s = SCENES[this.name()] ?? SCENES['alps'];
    const trees = s.trees
      ? [120, 150, 690, 720, 745].map((x, i) => `<path d="M${x} ${300 - (i % 2) * 10} q6 -40 12 0z" fill="#2f4420"/>`).join('')
      : '';
    const markup =
      `<svg viewBox="0 0 1000 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">` +
      `<defs><linearGradient id="${this.id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${s.sky[0]}"/><stop offset="1" stop-color="${s.sky[1]}"/></linearGradient></defs>` +
      `<rect width="1000" height="400" fill="url(#${this.id})"/>` +
      `<circle cx="${s.sun[1]}" cy="${s.sun[2]}" r="46" fill="${s.sun[0]}" opacity=".95"/>` +
      s.layers.map(([c, d]) => `<path d="${d}" fill="${c}"/>`).join('') +
      (s.snow ? `<path d="${s.snow}" fill="#eef3fb"/>` : '') +
      trees +
      `</svg>`;
    return this.sanitizer.bypassSecurityTrustHtml(markup);
  });
}
