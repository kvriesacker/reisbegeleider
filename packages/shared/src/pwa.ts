import {
  EnvironmentProviders,
  inject,
  isDevMode,
  provideEnvironmentInitializer,
} from "@angular/core";
import { NavigationStart, Router } from "@angular/router";
import { provideServiceWorker, SwUpdate } from "@angular/service-worker";
import { filter } from "rxjs";

/**
 * Registers the Angular service worker (ngsw) so the site is installable and the app shell works offline,
 * and makes new deploys reach installed apps without a manual refresh.
 *
 * When a new version has been downloaded, the page reloads on the next in-app navigation instead of
 * immediately, so nobody loses a half-filled form. A broken cache (unrecoverable state) reloads at once.
 */
export function providePwa(): EnvironmentProviders[] {
  return [
    provideServiceWorker("ngsw-worker.js", {
      enabled: !isDevMode(),
      registrationStrategy: "registerWhenStable:30000",
    }),
    provideEnvironmentInitializer(() => {
      const updates = inject(SwUpdate);
      if (!updates.isEnabled) return;
      const router = inject(Router);
      let ready = false;
      updates.versionUpdates
        .pipe(filter((e) => e.type === "VERSION_READY"))
        .subscribe(() => (ready = true));
      updates.unrecoverable.subscribe(() => location.reload());
      router.events
        .pipe(filter((e) => e instanceof NavigationStart))
        .subscribe((e) => {
          if (ready) location.assign((e as NavigationStart).url);
        });
      // Installed apps can stay open for days: look for a new version every hour as well.
      setInterval(
        () => updates.checkForUpdate().catch(() => undefined),
        60 * 60 * 1000,
      );
    }),
  ];
}
