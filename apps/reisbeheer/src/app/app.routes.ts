import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', title: 'Dashboard', loadComponent: () => import('./pages/dashboard').then((m) => m.DashboardPage) },
  { path: 'reizen', title: 'Reizen', loadComponent: () => import('./pages/trips').then((m) => m.TripsPage) },
  { path: 'reizen/:id', title: 'Reis', loadComponent: () => import('./pages/trip-detail').then((m) => m.TripDetailPage) },
  { path: 'begeleiders', title: 'Begeleiders', loadComponent: () => import('./pages/guides').then((m) => m.GuidesPage) },
  { path: 'begeleiders/:id', title: 'Begeleider', loadComponent: () => import('./pages/guide-detail').then((m) => m.GuideDetailPage) },
  { path: 'aanmeldingen', title: 'Aanmeldingen', loadComponent: () => import('./pages/applications').then((m) => m.ApplicationsPage) },
  { path: 'planning', title: 'Planning', loadComponent: () => import('./pages/planning').then((m) => m.PlanningPage) },
  // Pages from the mockup that aren't built on real data yet.
  ...['documenten', 'feedback', 'berichten', 'instellingen'].map((path) => ({
    path,
    title: path[0].toUpperCase() + path.slice(1),
    data: { name: path[0].toUpperCase() + path.slice(1) },
    loadComponent: () => import('./pages/coming-soon').then((m) => m.ComingSoonPage),
  })),
  { path: '**', redirectTo: '' },
];
