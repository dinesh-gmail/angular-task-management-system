import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from './auth.service';
import { TASK_API_BASE_URL } from '../../dashboard/task-api.service';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const authService = inject(AuthService);
  const token = authService.idToken();
  const taskApiBaseUrl = inject(TASK_API_BASE_URL);

  const isTaskApiRequest = request.url.startsWith(`${taskApiBaseUrl}/`);

  if (!token || !isTaskApiRequest) {
    return next(request);
  }

  return next(
    request.clone({
      setHeaders: {
        'x-auth-token': token,
      },
    }),
  );
};
