import { Component, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { AuthApiService, UserStatusResponse } from '../../../core/services/auth-api.service';
import { AppError } from '../../../core/services/error-handler.service';

/**
 * Login Component
 * Handles user authentication
 * Optimized with OnPush change detection
 */
@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, RouterModule, ReactiveFormsModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LoginComponent {
  loginForm: FormGroup;
  submitting = signal<boolean>(false);
  serverError = signal<string>('');

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private authApiService: AuthApiService,
    private router: Router
  ) {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]]
    });
  }

  get email() {
    return this.loginForm.get('email');
  }

  get password() {
    return this.loginForm.get('password');
  }

  onSubmit(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.serverError.set('');
    this.submitting.set(true);

    this.authService.login(this.loginForm.value).subscribe({
      next: () => {
        const user = this.authService.getUser();

        // Double-check status with backend in case user was blocked
        this.authApiService.checkUserStatus().subscribe({
          next: (status: UserStatusResponse) => {
            if (status.isBlocked) {
              // Immediately log out and stay on login page with clear message
              this.serverError.set('Your account has been blocked by admin. Please contact customer support.');
              this.authService.logout();
            } else {
              if (user?.isAdmin) {
                this.router.navigate(['/admin']);
              } else {
                this.router.navigate(['/']);
              }
            }
            this.submitting.set(false);
          },
          error: () => {
            // If status check fails, fall back to normal navigation
            if (user?.isAdmin) {
              this.router.navigate(['/admin']);
            } else {
              this.router.navigate(['/']);
            }
            this.submitting.set(false);
          }
        });
      },
      error: (error: AppError) => {
        const message = (error && error.message) ? error.message : 'Invalid email or password';
        const lower = message.toLowerCase();

        if (error.statusCode === 403 || lower.includes('blocked')) {
          this.serverError.set('Your account has been blocked by admin. Please contact customer support.');
        } else {
          this.serverError.set(message);
        }

        this.submitting.set(false);
      }
    });
  }

  navigateToRegister(): void {
    this.router.navigate(['/register']);
  }

  navigateToContact(): void {
    this.router.navigate(['/contact']);
  }
}

