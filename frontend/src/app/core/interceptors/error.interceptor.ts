import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { ErrorHandlerService } from '../services/error-handler.service';
import { AuthService } from '../services/auth.service';
import { Router } from '@angular/router';
import { APP_CONSTANTS } from '../constants/app.constants';

/**
 * Error Interceptor
 * Handles HTTP errors globally
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const errorHandler = inject(ErrorHandlerService);
  const authService = inject(AuthService);
  const router = inject(Router);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      const url = req.url || '';

      // Handle 401 Unauthorized - redirect to login (except when already on auth endpoints)
      if (error.status === 401 && !url.includes('/auth/login')) {
        authService.logout();
        router.navigate([APP_CONSTANTS.ROUTES.LOGIN], {
          queryParams: { returnUrl: router.url }
        });
      }

      // Handle 403 Forbidden - but DO NOT redirect for login attempts,
      // so blocked users stay on the login page and can see the error message.
      if (error.status === 403 && !url.includes('/auth/login')) {
        router.navigate([APP_CONSTANTS.ROUTES.HOME]);
      }

      // Format and log error
      const appError = errorHandler.handleHttpError(error);
      
      return throwError(() => appError);
    })
  );
};


