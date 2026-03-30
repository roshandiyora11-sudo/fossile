import { Component, OnInit, signal, ChangeDetectionStrategy, Signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { CartService } from '../../../core/services/cart.service';
import { OrdersService } from '../../../core/services/orders.service';
import { AuthService } from '../../../core/services/auth.service';
import { CartItem } from '../../../core/models/cart-item.model';
import { normalizeImage, FALLBACK_IMG } from '../../../shared/utils/image.util';

/**
 * Cart Component
 * Optimized with OnPush change detection
 */
@Component({
  selector: 'app-cart',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './cart.component.html',
  styleUrl: './cart.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CartComponent implements OnInit {
  cart!: Signal<CartItem[]>;
  totalPrice!: Signal<number>;
  placing = signal<boolean>(false);
  placedMsg = signal<string>('');

  normalizeImage = normalizeImage;
  readonly fallbackImg = FALLBACK_IMG;

  constructor(
    private cartService: CartService,
    private ordersService: OrdersService,
    private authService: AuthService,
    public router: Router
  ) {
    this.cart = this.cartService.cart;
    this.totalPrice = this.cartService.totalPrice;
  }

  ngOnInit(): void {
    const token = this.authService.getToken();
    if (!token) {
      alert('Please login first to access Cart.');
      this.router.navigate(['/login']);
    }
  }

  increaseQty(id: string): void {
    this.cartService.increaseQty(id);
  }

  decreaseQty(id: string): void {
    this.cartService.decreaseQty(id);
  }

  removeFromCart(id: string): void {
    this.cartService.removeFromCart(id);
  }

  clearCart(): void {
    this.cartService.clearCart();
  }

  onImageError(event: Event): void {
    const img = event.target as HTMLImageElement;
    img.onerror = null;
    img.src = this.fallbackImg;
  }

  checkout(): void {
    this.placing.set(true);
    const cartItems = this.cart();
    const user = this.authService.getUser();
    
    const items = cartItems.map((c) => ({
      productId: c._id || c.id,
      name: c.name,
      image: c.image,
      price: c.price,
      quantity: c.quantity,
    }));

    this.ordersService.createOrder({
      items,
      total: this.totalPrice(),
      userEmail: user?.email,
      userName: user?.name
    }).subscribe({
      next: () => {
        this.cartService.clearCart();
        this.placedMsg.set('Order placed successfully!');
        setTimeout(() => this.placedMsg.set(''), 2500);
        this.placing.set(false);
      },
      error: () => {
        this.placedMsg.set('Failed to place order');
        setTimeout(() => this.placedMsg.set(''), 2500);
        this.placing.set(false);
      }
    });
  }
}

