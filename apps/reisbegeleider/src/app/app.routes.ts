import { Routes } from '@angular/router';

const soon = (path: string, name: string, icon: string) => ({
  path,
  title: name,
  data: { name, icon },
  loadComponent: () => import('./pages/coming-soon').then((m) => m.ComingSoonPage),
});

export const routes: Routes = [
  { path: '', title: 'Start', loadComponent: () => import('./pages/start').then((m) => m.StartPage) },
  { path: 'gegevens', title: 'Gegevens', loadComponent: () => import('./pages/profile').then((m) => m.ProfilePage) },
  { path: 'ervaring', title: 'Reiservaring', loadComponent: () => import('./pages/experience').then((m) => m.ExperiencePage) },
  { path: 'aanmelden', title: 'Aanmelden', loadComponent: () => import('./pages/apply').then((m) => m.ApplyPage) },
  { path: 'reizen', title: 'Mijn reizen', loadComponent: () => import('./pages/my-trips').then((m) => m.MyTripsPage) },
  // Pages from the mockup that aren't built on real data yet.
  soon('documenten', 'Documenten', 'doc'),
  soon('beschikbaarheid', 'Beschikbaarheid', 'cal'),
  soon('feedback', 'Feedback', 'star'),
  soon('info', 'Belangrijke info', 'info'),
  { path: '**', redirectTo: '' },
];
