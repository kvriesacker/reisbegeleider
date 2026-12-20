import { Injectable, computed, inject } from '@angular/core';
import { httpResource } from '@angular/common/http';
import { GuideDetail } from '@reisbegeleider/shared';
import { CurrentGuideService } from './current-guide.service';

/** The current guide's full profile, shared by all pages. Call `reload()` after a write. */
@Injectable({ providedIn: 'root' })
export class MeStore {
  private readonly current = inject(CurrentGuideService);
  readonly resource = httpResource<GuideDetail>(() => `/api/guides/${this.current.id()}`);
  readonly me = computed(() => (this.resource.hasValue() ? this.resource.value() : undefined));
  readonly firstName = computed(() => this.me()?.name.split(' ')[0] ?? '');

  reload() {
    this.resource.reload();
  }
}
