import {
  HttpErrorResponse,
  HttpInterceptorFn,
} from '@angular/common/http';

import { inject } from '@angular/core';

import {
  catchError,
  finalize,
  map,
  Observable,
  shareReplay,
  switchMap,
  throwError,
} from 'rxjs';

import { AuthService } from '../services/auth.services';

let refreshInProgress$: Observable<string> | null = null;

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const token = authService.getToken();

  const isApiRequest = req.url.startsWith(
    'https://project-dionysus.onrender.com/api/'
  );

  const isAuthRequest =
    req.url.includes('/api/auth/login') ||
    req.url.includes('/api/auth/register') ||
    req.url.includes('/api/auth/refresh');

  // Attach the current access token to API requests.
  const authRequest =
    token && isApiRequest
      ? req.clone({
          setHeaders: {
            Authorization: `Bearer ${token}`,
          },
        })
      : req;

  return next(authRequest).pipe(
    catchError((error: HttpErrorResponse) => {
      // Only refresh when an API request fails with 401.
      if (
        error.status !== 401 ||
        !isApiRequest ||
        isAuthRequest
      ) {
        return throwError(() => error);
      }

      // If another request is already refreshing, reuse it.
      if (!refreshInProgress$) {
        refreshInProgress$ = authService.refreshToken().pipe(
          map((response) => response.token),
          catchError((refreshError) => {
            authService.logout();
            return throwError(() => refreshError);
          }),
          finalize(() => {
            refreshInProgress$ = null;
          }),
          shareReplay(1)
        );
      }

      return refreshInProgress$.pipe(
        switchMap((newToken) => {
          // Retry the original request with the new access token.
          const retryRequest = req.clone({
            setHeaders: {
              Authorization: `Bearer ${newToken}`,
            },
          });

          return next(retryRequest);
        })
      );
    })
  );
};
