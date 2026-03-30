import { Component, OnInit, signal, ChangeDetectionStrategy, Signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { User } from '../../../core/models/user.model';
import { AuthService } from '../../../core/services/auth.service';

/**
 * Profile Component
 * Optimized with OnPush change detection
 */
@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProfileComponent implements OnInit {
  user!: Signal<User | null>;

  constructor(
    private authService: AuthService,
    public router: Router
  ) {
    this.user = this.authService.user;
  }

  ngOnInit(): void {
    const token = this.authService.getToken();
    const user = this.authService.getUser();
    if (!token || !user) {
      alert('Please login to view your profile.');
      this.router.navigate(['/login']);
    }
  }

  onLogout(): void {
    this.authService.logout();
  }
}

