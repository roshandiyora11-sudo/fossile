import { Injectable, signal, computed, effect, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Observable } from 'rxjs';
import { User } from '../models/user.model';
import { APP_CONSTANTS } from '../constants/app.constants';
import { AuthApiService, LoginPayload, RegisterPayload } from './auth-api.service';
import { LoggerService } from './logger.service';

/**
 * Authentication Service
 * Manages user authentication state using Angular Signals
 */
@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly userSignal = signal<User | null>(this.loadUserFromStorage());
  private readonly tokenSignal = signal<string | null>(this.loadTokenFromStorage());
  private readonly authApiService = inject(AuthApiService);
  private readonly logger = inject(LoggerService);

  readonly user = this.userSignal.asReadonly();
  readonly token = this.tokenSignal.asReadonly();
  readonly isAuthenticated = computed(() => !!this.tokenSignal());
  readonly isAdmin = computed(() => this.userSignal()?.isAdmin ?? false);

  constructor(private router: Router) {
    effect(() => {
      const token = this.tokenSignal();
      const user = this.userSignal();
      
      if (token && user) {
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(user));
      } else {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
      }
    });
  }

  setAuth(token: string, user: User): void {
    this.tokenSignal.set(token);
    this.userSignal.set(user);
  }

  getToken(): string | null {
    return this.tokenSignal();
  }

  getUser(): User | null {
    return this.userSignal();
  }

  login(credentials: LoginPayload): Observable<void> {
    return new Observable(observer => {
      this.authApiService.login(credentials).subscribe({
        next: (response) => {
          this.setAuth(response.token, response.user);
          this.logger.info('User logged in successfully', { email: response.user.email });
          observer.next();
          observer.complete();
        },
        error: (error) => {
          this.logger.error('Login failed', error);
          observer.error(error);
        }
      });
    });
  }

  register(credentials: RegisterPayload): Observable<void> {
    return new Observable(observer => {
      this.authApiService.register(credentials).subscribe({
        next: () => {
          this.logger.info('User registered successfully', { email: credentials.email });
          observer.next();
          observer.complete();
        },
        error: (error) => {
          this.logger.error('Registration failed', error);
          observer.error(error);
        }
      });
    });
  }

  logout(): void {
    this.logger.info('User logged out');
    this.tokenSignal.set(null);
    this.userSignal.set(null);
    this.router.navigate([APP_CONSTANTS.ROUTES.LOGIN]);
  }

  private loadUserFromStorage(): User | null {
    try {
      if (typeof window === 'undefined' || !localStorage) {
        return null;
      }
      const userStr = localStorage.getItem(APP_CONSTANTS.STORAGE_KEYS.USER);
      return userStr ? JSON.parse(userStr) : null;
    } catch {
      return null;
    }
  }

  private loadTokenFromStorage(): string | null {
    try {
      if (typeof window === 'undefined' || !localStorage) {
        return null;
      }
      return localStorage.getItem(APP_CONSTANTS.STORAGE_KEYS.TOKEN);
    } catch {
      return null;
    }
  }
}

