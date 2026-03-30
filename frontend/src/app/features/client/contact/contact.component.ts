import { Component, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';

/**
 * Contact Component
 */
@Component({
  selector: 'app-contact',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './contact.component.html',
  styleUrl: './contact.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ContactComponent implements OnInit {
  contactForm: FormGroup;
  submitting = signal<boolean>(false);
  toast = signal<string>('');

  constructor(
    private fb: FormBuilder,
    private apiService: ApiService,
    private authService: AuthService
  ) {
    this.contactForm = this.fb.group({
      email: [''],
      message: ['', [Validators.required]]
    });
  }

  ngOnInit(): void {
    const user = this.authService.getUser();
    const blockedUserEmail = localStorage.getItem('blockedUserEmail') || '';
    const displayEmail = user?.email || blockedUserEmail;

    if (displayEmail) {
      this.contactForm.patchValue({ email: displayEmail });
    }
  }

  get message() {
    return this.contactForm.get('message');
  }

  onSubmit(): void {
    if (this.contactForm.invalid) {
      this.contactForm.markAllAsTouched();
      if (!this.contactForm.value.message) {
        this.toast.set('Please fill the message field.');
        setTimeout(() => this.toast.set(''), 2000);
      }
      return;
    }

    const user = this.authService.getUser();
    const blockedUserEmail = localStorage.getItem('blockedUserEmail') || '';
    const userEmail = this.contactForm.value.email || user?.email || blockedUserEmail;

    if (!userEmail) {
      this.toast.set('Please enter your email address.');
      setTimeout(() => this.toast.set(''), 2000);
      return;
    }

    this.submitting.set(true);

    this.apiService.createSupportTicket({
      message: this.contactForm.value.message,
      userEmail: userEmail,
      userName: user?.name || ''
    }).subscribe({
      next: () => {
        this.contactForm.patchValue({ message: '' });
        this.toast.set('Support request submitted.');
        setTimeout(() => this.toast.set(''), 2000);
        if (blockedUserEmail) {
          localStorage.removeItem('blockedUserEmail');
        }
        this.submitting.set(false);
      },
      error: (error: Error) => {
        this.toast.set(error.message || 'Failed to submit');
        setTimeout(() => this.toast.set(''), 2500);
        this.submitting.set(false);
      }
    });
  }
}

