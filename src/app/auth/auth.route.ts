import { inject } from '@angular/core';
import { CanActivateFn, Routes, Router } from '@angular/router';
import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = () => {
  return inject(AuthService).isAuthenticated() ? true : inject(Router).parseUrl('/login');
};

export const authRoutes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./sign-in-page').then((module) => module.SignInPage),
    title: 'Sign in | Taskflow',
  },
  {
    path: 'logout',
    loadComponent: () => import('./oidc-logout-page').then((module) => module.OidcLogoutPage),
    title: 'Sign out | Taskflow',
  },
  {
    path: 'signup',
    loadComponent: () => import('./sign-up-page').then((module) => module.SignUpPage),
    title: 'Create account | Taskflow',
  },
];
