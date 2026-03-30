import { Component, signal, ChangeDetectionStrategy, Signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';
import { AuthService } from '../../../core/services/auth.service';
import { User } from '../../../core/models/user.model';
import { CartService } from '../../../core/services/cart.service';

/**
 * Navbar Component
 * Main navigation with user profile
 * Optimized with OnPush change detection
 */
@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class NavbarComponent {
  user!: Signal<User | null>;
  isAdmin!: Signal<boolean>;
  isAdminRoute = signal<boolean>(false);
  cartCount!: Signal<number>;
  showSearch = signal<boolean>(false);
  searchValue = signal<string>('');

  constructor(
    private authService: AuthService,
    private cartService: CartService,
    private router: Router
  ) {
    this.user = this.authService.user;
    this.isAdmin = this.authService.isAdmin;
    this.cartCount = computed(() => this.cartService.totalItems());
    // Update isAdminRoute when route changes
    this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe((event: NavigationEnd) => {
        this.isAdminRoute.set(event.urlAfterRedirects.startsWith('/admin'));
      });
    
    // Initial check
    this.isAdminRoute.set(this.router.url.startsWith('/admin'));
  }

  onLogout(): void {
    this.authService.logout();
  }

  onSearchClick(): void {
    const next = !this.showSearch();
    this.showSearch.set(next);
    this.router.navigate(['/'], { fragment: 'products' });

    if (!next) {
      this.searchValue.set('');
      window.dispatchEvent(new CustomEvent('product-search', { detail: { term: '' } }));
      return;
    }

    setTimeout(() => {
      const input = document.querySelector<HTMLInputElement>('.navbar-search-input');
      if (input) {
        input.focus();
        input.select();
      }
    }, 0);
  }

  onSearchInput(term: string): void {
    this.searchValue.set(term);
    window.dispatchEvent(new CustomEvent('product-search', { detail: { term } }));
  }

  navigateToProfile(): void {
    this.router.navigate(['/profile']);
  }

  navigateToLogin(): void {
    this.router.navigate(['/login']);
  }

  navigateToAdmin(): void {
    this.router.navigate(['/admin']);
  }

  getUserInitial(): string {
    const user = this.user();
    if (!user) return '?';
    return (user.name || user.email || 'U').charAt(0).toUpperCase();
  }

  getUserDisplayName(): string {
    const user = this.user();
    if (!user) return 'Guest';
    return user.name || user.email || 'Guest';
  }
}

