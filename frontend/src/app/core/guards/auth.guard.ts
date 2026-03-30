import { inject } from '@angular/core';
import { Router, CanActivateFn } from '@angular/router';
import { AuthService } from '../services/auth.service';

/**
 * Auth Guard
 * Protects routes that require authentication.
 * Admins are redirected to admin panel — they are not treated as customers on customer-only routes.
 */
export const authGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.isAuthenticated()) {
    router.navigate(['/login'], { queryParams: { returnUrl: state.url } });
    return false;
  }

  const customerOnlyPaths = ['/profile', '/orders', '/cart'];
  const isCustomerRoute = customerOnlyPaths.some(p => state.url.startsWith(p));
  if (isCustomerRoute && authService.isAdmin()) {
    router.navigate(['/admin']);
    return false;
  }

  return true;
};

