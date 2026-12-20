import { Injectable, signal } from '@angular/core';

const KEY = 'rb-guide-id';

/**
 * Which guide is "logged in".
 * There is no authentication yet: the header has a demo picker to view the portal as any guide.
 * Replace this with the logged-in user's id once login exists.
 */
@Injectable({ providedIn: 'root' })
export class CurrentGuideService {
  readonly id = signal(this.read());

  set(id: number) {
    this.id.set(id);
    try {
      localStorage.setItem(KEY, String(id));
    } catch {
      /* private mode */
    }
  }

  private read(): number {
    try {
      return Number(localStorage.getItem(KEY)) || 1;
    } catch {
      return 1;
    }
  }
}
