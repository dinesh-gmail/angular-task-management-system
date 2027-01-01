import { inject } from '@angular/core';
import { CanActivateFn, Routes, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const authGuard: CanActivateFn = () => {
  return inject(AuthService).isAuthenticated() ? true : inject(Router).parseUrl('/login');
};

export const authRoutes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('../pages/sign-in-page').then((module) => module.SignInPage),
    title: 'Sign in | Dinesh Kumar Sahoo',
  },
  {
    path: 'logout',
    loadComponent: () => import('../pages/oidc-logout-page').then((module) => module.OidcLogoutPage),
    title: 'Sign out | Dinesh Kumar Sahoo',
  },
  {
    path: 'signup',
    loadComponent: () => import('../pages/sign-up-page').then((module) => module.SignUpPage),
    title: 'Create account | Dinesh Kumar Sahoo',
  },
];
