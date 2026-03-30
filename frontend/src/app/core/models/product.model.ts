/**
 * Product model interface
 */
export interface Product {
  _id: string;
  name: string;
  price: number;
  image?: string;
  description?: string;
  category?: string;
  target?: string;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

