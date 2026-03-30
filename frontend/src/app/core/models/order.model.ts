/**
 * Order item model
 */
export interface OrderItem {
  productId: string;
  name: string;
  image?: string;
  price: number;
  quantity: number;
  status?: 'pending' | 'accepted' | 'cancelled';
}

/**
 * Order model
 */
export interface Order {
  _id: string;
  items: OrderItem[];
  total: number;
  userEmail?: string;
  userName?: string;
  createdAt?: string;
  updatedAt?: string;
   status?: 'pending' | 'accepted' | 'cancelled';
}

