import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { AUTH_API_BASE_URL, authConfig } from './auth/config/auth.config';
import { TASK_API_BASE_URL } from './dashboard/task-api.service';
import { authInterceptor } from './auth/services/auth.interceptor';
import { provideAuth, withAppInitializerAuthCheck } from 'angular-auth-oidc-client';
import { environment } from './environment';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(withInterceptors([authInterceptor])),
    { provide: AUTH_API_BASE_URL, useValue: 'http://localhost:3000/auth' },
    { provide: TASK_API_BASE_URL, useValue: environment.taskApiBaseUrl },
    provideAuth(authConfig, withAppInitializerAuthCheck()),
  ],
};
