import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Application, Guide, GuideUpdate } from '@reisbegeleider/shared';

/**
 * Writes to the shared API. Reads use `httpResource()` in the pages.
 * All calls use relative `/api` URLs (dev proxy locally, Vercel rewrite in production).
 */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);

  updateGuide(id: number, data: GuideUpdate) {
    return this.http.patch<Guide>(`/api/guides/${id}`, data);
  }

  apply(guideId: number, tripId: number, message: string) {
    return this.http.post<Application>('/api/applications', { guideId, tripId, message });
  }
}

/** Turns an API error into a Dutch message for the user. */
export function errorMessage(err: unknown): string {
  const msg = (err as { error?: { message?: unknown } })?.error?.message;
  if (typeof msg === 'string') return msg.charAt(0).toUpperCase() + msg.slice(1);
  return 'Er ging iets mis. Probeer het opnieuw.';
}
