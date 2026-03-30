import { Component, Input, Output, EventEmitter, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Router } from '@angular/router';
import { Product } from '../../../core/models/product.model';
import { AuthService } from '../../../core/services/auth.service';
import { normalizeImage, FALLBACK_IMG } from '../../utils/image.util';

/**
 * Product Card Component
 * Optimized with OnPush change detection
 */
@Component({
  selector: 'app-product-card',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './product-card.component.html',
  styleUrl: './product-card.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProductCardComponent {
  @Input({ required: true }) product!: Product;
  @Output() addToCart = new EventEmitter<Product>();

  isAdmin = computed(() => this.authService.isAdmin());
  readonly fallbackImg = FALLBACK_IMG;

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  normalizeImage(src: string | undefined): string | undefined {
    return normalizeImage(src);
  }

  onImageError(event: Event): void {
    const img = event.target as HTMLImageElement;
    img.onerror = null;
    img.src = this.fallbackImg;
  }

  onAddToCartClick(event: Event): void {
    event.stopPropagation();
    const token = this.authService.getToken();
    const user = this.authService.getUser();
    
    if (!token || !user) {
      const shouldLogin = window.confirm('Please login first then add product.');
      if (shouldLogin) {
        this.router.navigate(['/login']);
      }
      return;
    }
    
    this.addToCart.emit(this.product);
    this.showToast('Added to cart');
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

