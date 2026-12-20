import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Application, ApplicationStatus, AssignmentResult } from '@reisbegeleider/shared';

/**
 * All API calls use a relative `/api` path:
 * - locally, `ng serve` proxies it to the NestJS dev server (apps/reisbeheer/proxy.conf.json)
 * - in production, Vercel rewrites it to the Render API (apps/reisbeheer/vercel.json)
 *
 * Reads are done with `httpResource()` directly in the page components;
 * writes go through this service.
 */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);

  setApplicationStatus(id: number, status: ApplicationStatus) {
    return this.http.patch<Application>(`/api/applications/${id}`, { status });
  }

  setGuidesNeeded(tripId: number, guidesNeeded: number) {
    return this.http.patch<{ id: number; guidesNeeded: number }>(`/api/trips/${tripId}`, { guidesNeeded });
  }

  /** Select (true) or unselect (false) a guide for a trip. Selecting requires an open application. */
  setAssignment(tripId: number, guideId: number, assigned: boolean) {
    const url = `/api/trips/${tripId}/guides/${guideId}`;
    return assigned ? this.http.put<AssignmentResult>(url, {}) : this.http.delete<AssignmentResult>(url);
  }
}
