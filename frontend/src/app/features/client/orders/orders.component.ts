import { Component, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { Order } from '../../../core/models/order.model';
import { OrdersService } from '../../../core/services/orders.service';
import { AuthService } from '../../../core/services/auth.service';
import { normalizeImage, FALLBACK_IMG } from '../../../shared/utils/image.util';

/**
 * Orders Component
 * Optimized with OnPush change detection
 */
@Component({
  selector: 'app-orders',
  standalone: true,
  imports: [CommonModule, DatePipe],
  templateUrl: './orders.component.html',
  styleUrl: './orders.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class OrdersComponent implements OnInit {
  orders = signal<Order[]>([]);
  loading = signal<boolean>(true);
  error = signal<string>('');
  readonly fallbackImg = FALLBACK_IMG;

  constructor(
    private ordersService: OrdersService,
    private authService: AuthService,
    public router: Router
  ) {}

  ngOnInit(): void {
    const user = this.authService.getUser();
    const token = this.authService.getToken();
    
    if (!user || !token) {
      alert('Please login to view your orders.');
      this.router.navigate(['/login']);
      return;
    }

    this.loadOrders(user.email);
  }

  private loadOrders(userEmail: string): void {
    this.loading.set(true);
    this.ordersService.fetchUserOrders(userEmail).subscribe({
      next: (data) => {
        this.orders.set(data || []);
        this.error.set('');
        this.loading.set(false);
      },
      error: (error: Error) => {
        this.error.set(error.message || 'Failed to load orders');
        this.orders.set([]);
        this.loading.set(false);
      }
    });
  }

  normalizeImage(src: string | undefined): string | undefined {
    return normalizeImage(src);
  }

  onImageError(event: Event): void {
    const img = event.target as HTMLImageElement;
    img.onerror = null;
    img.src = this.fallbackImg;
  }

  getItemStatusColor(status: string | undefined): string {
    if (status === 'pending') return '#ff9800';
    if (status === 'accepted') return '#4caf50';
    return '#f44336';
  }
}

