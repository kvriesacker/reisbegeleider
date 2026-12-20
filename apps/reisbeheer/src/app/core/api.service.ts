import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Application, ApplicationStatus } from '@reisbegeleider/shared';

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
}
