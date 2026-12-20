import { Injectable, signal } from '@angular/core';

export interface Palette {
  key: string;
  label: string;
  swatches: string[];
}

/** Theme keys are shared by both sites (same localStorage key), each site has its own swatches. */
export const PALETTE_KEYS = ['systeem', 'licht', 'donker', 'oceaan', 'zonsondergang', 'bos', 'middernacht'] as const;

/** Swatches for the reisbeheer (admin) site. */
export const PALETTES: Palette[] = [
  { key: 'systeem', label: 'Systeem (automatisch)', swatches: ['#f0f2f8', '#1d2140', '#6c5ffc'] },
  { key: 'licht', label: 'Licht', swatches: ['#f0f2f8', '#1d2140', '#6c5ffc'] },
  { key: 'donker', label: 'Donker', swatches: ['#12152a', '#1c2038', '#6c5ffc'] },
  { key: 'oceaan', label: 'Oceaan', swatches: ['#eaf4f6', '#0b3a4a', '#0e7c9b'] },
  { key: 'zonsondergang', label: 'Zonsondergang', swatches: ['#fbf2ec', '#3a1e2b', '#d9573a'] },
  { key: 'bos', label: 'Bos', swatches: ['#eef3ec', '#17301f', '#2f8f5b'] },
  { key: 'middernacht', label: 'Middernacht', swatches: ['#090c16', '#121828', '#f2b51d'] },
];

const KEY = 'bb-theme';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  readonly current = signal(this.read());

  set(key: string) {
    this.current.set(key);
    const root = document.documentElement;
    if (key === 'systeem') root.removeAttribute('data-pal');
    else root.setAttribute('data-pal', key);
    try {
      localStorage.setItem(KEY, key);
    } catch {
      /* private mode */
    }
  }

  private read(): string {
    try {
      return localStorage.getItem(KEY) ?? 'systeem';
    } catch {
      return 'systeem';
    }
  }
}
