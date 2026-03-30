import { Component, OnInit, OnDestroy, signal, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ProductCardComponent } from '../../../shared/components/product-card/product-card.component';
import { Product } from '../../../core/models/product.model';
import { ProductsService } from '../../../core/services/products.service';
import { CartService } from '../../../core/services/cart.service';
import { normalizeImage } from '../../../shared/utils/image.util';

/**
 * Home Component
 * Luxury watch e-commerce home page with product listings
 * Optimized with OnPush change detection
 */
@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterModule, ProductCardComponent],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class HomeComponent implements OnInit, OnDestroy {
  products = signal<Product[]>([]);
  searchTerm = signal<string>('');
  loading = signal<boolean>(true);
  error = signal<string>('');
  brands = ['GUCCI', 'PRADA', 'DIOR', 'YSL'];
  
  featuredProduct = computed(() => {
    const prods = this.products();
    return prods.length > 0 ? prods[0] : null;
  });
  
  filteredProducts = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();
    if (!term) {
      return this.products();
    }
    return this.products().filter(p =>
      p.name?.toLowerCase().includes(term)
    );
  });

  normalizeImage = normalizeImage;

  private productToggleHandler = this.handleProductToggle.bind(this);
  private storageHandler = this.handleStorageChange.bind(this);
  private searchHandler = this.handleSearchChange.bind(this);

  constructor(
    private productsService: ProductsService,
    private cartService: CartService
  ) {
    if (typeof window !== 'undefined') {
      window.addEventListener('product-toggled', this.productToggleHandler);
      window.addEventListener('storage', this.storageHandler);
      window.addEventListener('product-search', this.searchHandler as EventListener);
    }
  }

  ngOnInit(): void {
    this.loadProducts();
  }

  private loadProducts(): void {
    this.loading.set(true);
    this.productsService.fetchProducts(false).subscribe({
      next: (data) => {
        const activeProducts = (data || []).filter((p) => p.isActive !== false);
        this.products.set(activeProducts);
        this.loading.set(false);
      },
      error: (error: Error) => {
        this.error.set(error.message || 'Failed to load products');
        this.loading.set(false);
      }
    });
  }

  handleAddToCart(product: Product): void {
    const token = localStorage.getItem('token');
    const userStr = localStorage.getItem('user');
    if (!token || !userStr) {
      alert('Please login first to add items to your cart.');
      return;
    }
    this.cartService.addToCart(product);
  }

  scrollToProducts(): void {
    const element = document.getElementById('products');
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  private handleProductToggle(event: any): void {
    const detail = event.detail || {};
    const { id, isActive } = detail;
    if (!id) return;

    if (isActive === false) {
      this.products.update(prev => prev.filter((p) => p._id !== id));
    } else if (isActive === true) {
      this.productsService.getProduct(id).subscribe({
        next: (prod) => {
          if (prod && prod.isActive !== false) {
            this.products.update(prev => 
              prev.find((p) => p._id === id) ? prev : [prod, ...prev]
            );
          }
        },
        error: () => {}
      });
    }
  }

  private handleStorageChange(event: StorageEvent): void {
    if (event.key !== 'product-toggled' || !event.newValue) return;
    try {
      const payload = JSON.parse(event.newValue);
      this.handleProductToggle({ detail: payload });
    } catch {}
  }

  ngOnDestroy(): void {
    if (typeof window !== 'undefined') {
      window.removeEventListener('product-toggled', this.productToggleHandler);
      window.removeEventListener('storage', this.storageHandler);
      window.removeEventListener('product-search', this.searchHandler as EventListener);
    }
  }

  private handleSearchChange(event: CustomEvent<{ term: string }>): void {
    const term = event.detail?.term ?? '';
    this.searchTerm.set(term);
  }
}
