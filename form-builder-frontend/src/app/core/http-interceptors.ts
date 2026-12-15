import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from './auth.service';
import { NotificationService } from './notification.service';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const token = inject(AuthService).token();
  if (!token || request.url.startsWith('/api/auth/')) return next(request);
  return next(request.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
};

export const errorInterceptor: HttpInterceptorFn = (request, next) => {
  const router = inject(Router);
  const auth = inject(AuthService);
  const notifications = inject(NotificationService);
  return next(request).pipe(catchError((error: unknown) => {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 401 && !request.url.startsWith('/api/auth/')) {
        return auth.refreshSession().pipe(switchMap(refreshed => {
          if (refreshed && auth.token()) {
            return next(request.clone({ setHeaders: { Authorization: `Bearer ${auth.token()}` } }));
          }
          auth.logout();
          void router.navigate(['/login']);
          notifications.show('Your session expired. Please sign in again.');
          return throwError(() => error);
        }));
      } else if (error.status === 401 && request.url.endsWith('/login')) {
        notifications.show(error.error?.message ?? 'Invalid email or password.');
      } else if (error.status !== 401) {
        const message = error.error?.message ?? (error.status === 0
          ? 'The server is unavailable. Check your connection and try again.'
          : 'The request could not be completed.');
        notifications.show(message);
      }
    }
    return throwError(() => error);
  }));
};
