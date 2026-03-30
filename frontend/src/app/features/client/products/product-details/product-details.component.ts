import { Component, OnInit, signal, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { Product } from '../../../../core/models/product.model';
import { ApiService } from '../../../../core/services/api.service';
import { CartService } from '../../../../core/services/cart.service';
import { AuthService } from '../../../../core/services/auth.service';
import { normalizeImage, FALLBACK_IMG } from '../../../../shared/utils/image.util';

/**
 * Product Details Component
 * Optimized with OnPush change detection
 */
@Component({
  selector: 'app-product-details',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './product-details.component.html',
  styleUrl: './product-details.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProductDetailsComponent implements OnInit {
  product = signal<Product | null>(null);
  loading = signal<boolean>(true);
  error = signal<string>('');
  isAdmin = computed(() => this.authService.isAdmin());
  readonly fallbackImg = FALLBACK_IMG;

  constructor(
    private route: ActivatedRoute,
    private apiService: ApiService,
    private cartService: CartService,
    private authService: AuthService,
    private location: Location
  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.loadProduct(id);
    }
  }

  private loadProduct(id: string): void {
    this.loading.set(true);
    this.apiService.getProduct(id).subscribe({
      next: (data) => {
        this.product.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Failed to load product');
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

  onAddToCart(): void {
    const token = this.authService.getToken();
    const user = this.authService.getUser();
    if (!token || !user) {
      alert('Please login first to add items to your cart.');
      return;
    }
    const product = this.product();
    if (product) {
      this.cartService.addToCart(product);
      this.showToast('Added to cart');
    }
  }

  goBack(): void {
    this.location.back();
  }

  private showToast(message: string): void {
    const toast = document.createElement('div');
    toast.textContent = message;
    Object.assign(toast.style, {
      position: 'fixed',
      top: '72px',
      left: '50%',
      transform: 'translateX(-50%)',
      background: '#1b5e20',
      color: '#e8f5e9',
      padding: '10px 14px',
      borderRadius: '10px',
      border: '1px solid #2e7d32',
      fontWeight: '800',
      zIndex: '2000'
    });
    document.body.appendChild(toast);
    setTimeout(() => {
      try {
        document.body.removeChild(toast);
      } catch {}
    }, 1500);
  }
}

