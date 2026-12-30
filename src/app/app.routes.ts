import { Routes } from '@angular/router';
import { authGuard, authRoutes } from './auth/auth.route';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./public/public-home.component').then((module) => module.PublicHomeComponent),
    title: 'Taskflow | Make room for good work',
  },
  ...authRoutes,
  {
    path: 'dashboard',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./dashboard/dashboard.component').then((module) => module.DashboardComponent),
    title: 'Dashboard | Taskflow',
  },
  {
    path: 'enterprise',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./enterprise/enterprise.component').then((module) => module.EnterpriseComponent),
    title: 'Enterprise Workspace | Taskflow',
  },
  {
    path: 'forms',
    loadComponent: () =>
      import('./forms/forms.component').then((module) => module.FormsComponent),
    title: 'Signals Form API Practise',
  },
  {
    path: '**',
    loadComponent: () =>
      import('./public/page-not-found.component').then((module) => module.PageNotFoundComponent),
    title: 'Page not found | Taskflow',
  },
];
