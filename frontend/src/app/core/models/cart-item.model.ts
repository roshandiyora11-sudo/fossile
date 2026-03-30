import { Product } from './product.model';

/**
 * Cart item model
 */
export interface CartItem extends Product {
  id: string;
  quantity: number;
}

