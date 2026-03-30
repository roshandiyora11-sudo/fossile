import { Injectable, signal, computed, effect } from '@angular/core';
import { CartItem } from '../models/cart-item.model';
import { Product } from '../models/product.model';

/**
 * Cart Service
 * Manages shopping cart state using Angular Signals
 */
@Injectable({
  providedIn: 'root'
})
export class CartService {
  private readonly cartSignal = signal<CartItem[]>(this.loadCartFromStorage());

  readonly cart = this.cartSignal.asReadonly();
  readonly totalPrice = computed(() => {
    return this.cart().reduce((acc, item) => acc + item.price * item.quantity, 0);
  });
  readonly totalItems = computed(() => {
    return this.cart().reduce((acc, item) => acc + item.quantity, 0);
  });

  constructor() {
    effect(() => {
      const cartValue = this.cartSignal();
      localStorage.setItem('cart', JSON.stringify(cartValue));
    });
  }

  addToCart(product: Product): void {
    const itemId = this.getId(product);
    const currentCart = this.cartSignal();
    const existing = currentCart.find((c) => c.id === itemId);

    if (existing) {
      this.cartSignal.update(cart =>
        cart.map((c) =>
          c.id === itemId ? { ...c, quantity: c.quantity + 1 } : c
        )
      );
    } else {
      this.cartSignal.update(cart => [
        ...cart,
        { ...product, id: itemId, quantity: 1 }
      ]);
    }
  }

  increaseQty(id: string): void {
    this.cartSignal.update(cart =>
      cart.map((c) =>
        c.id === id ? { ...c, quantity: c.quantity + 1 } : c
      )
    );
  }

  decreaseQty(id: string): void {
    this.cartSignal.update(cart =>
      cart.map((c) =>
        c.id === id && c.quantity > 1
          ? { ...c, quantity: c.quantity - 1 }
          : c
      )
    );
  }

  removeFromCart(id: string): void {
    this.cartSignal.update(cart => cart.filter((c) => c.id !== id));
  }

  clearCart(): void {
    this.cartSignal.set([]);
  }

  private getId(item: Product | CartItem): string {
    return (item as Product & CartItem)?._id ?? (item as CartItem)?.id ?? '';
  }

  private loadCartFromStorage(): CartItem[] {
    try {
      const savedCart = localStorage.getItem('cart');
      return savedCart ? JSON.parse(savedCart) : [];
    } catch {
      return [];
    }
  }
}

