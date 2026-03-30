import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NavbarComponent } from './shared/components/navbar/navbar.component';
import { FooterComponent } from './shared/components/footer/footer.component';
import { UserStatusService } from './core/services/user-status.service';

/**
 * Root App Component
 * Optimized with OnPush change detection
 */
@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, NavbarComponent, FooterComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class App implements OnInit {
  title = 'Aura Luxe';

  constructor(private userStatusService: UserStatusService) {}

  ngOnInit(): void {
    // Initialize session
    try {
      if (typeof window !== 'undefined' && !sessionStorage.getItem('sessionInitialized')) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        sessionStorage.setItem('sessionInitialized', '1');
      }
    } catch {}
  }
}
