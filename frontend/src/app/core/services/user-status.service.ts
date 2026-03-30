import { Injectable, OnDestroy } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { interval, filter, Subject, takeUntil } from 'rxjs';
import { ApiService } from './api.service';
import { AuthApiService } from './auth-api.service';
import { AuthService } from './auth.service';
import { ConfigService } from './config.service';
import { LoggerService } from './logger.service';
import { APP_CONSTANTS } from '../constants/app.constants';

/**
 * User Status Service
 * Periodically checks if user is blocked
 */
@Injectable({
  providedIn: 'root'
})
export class UserStatusService implements OnDestroy {
  private readonly destroy$ = new Subject<void>();
  private readonly checkInterval: number;

  constructor(
    private authApiService: AuthApiService,
    private authService: AuthService,
    private router: Router,
    private config: ConfigService,
    private logger: LoggerService
  ) {
    this.checkInterval = config.userStatusCheckInterval;
    this.initializeStatusChecking();
  }

  private initializeStatusChecking(): void {
    this.router.events
      .pipe(
        filter(event => event instanceof NavigationEnd),
        takeUntil(this.destroy$)
      )
      .subscribe((event: NavigationEnd) => {
        const path = event.urlAfterRedirects || event.url;
        if (path !== APP_CONSTANTS.ROUTES.LOGIN && !path.startsWith(APP_CONSTANTS.ROUTES.ADMIN)) {
          this.checkUserStatus();
        }
      });

    interval(this.checkInterval)
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        const currentPath = this.router.url;
        if (currentPath !== APP_CONSTANTS.ROUTES.LOGIN && !currentPath.startsWith(APP_CONSTANTS.ROUTES.ADMIN)) {
          this.checkUserStatus();
        }
      });
  }

  private checkUserStatus(): void {
    const token = this.authService.getToken();
    if (!token) return;

    this.authApiService.checkUserStatus().subscribe({
      next: (result) => {
        if (result.isBlocked) {
          const user = this.authService.getUser();
          if (user?.email) {
            localStorage.setItem(APP_CONSTANTS.STORAGE_KEYS.BLOCKED_USER_EMAIL, user.email);
          }
          this.authService.logout();
          this.logger.warn('User account blocked', { email: user?.email });
          alert('Your account has been blocked by admin. You have been logged out.');
        }
      },
      error: (error: { loggedOut?: boolean }) => {
        if (error.loggedOut) return;
        this.logger.error('Error checking user status', error);
      }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}

