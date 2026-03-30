import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseApiService } from './base-api.service';
import { Product } from '../models/product.model';
import { APP_CONSTANTS } from '../constants/app.constants';

/**
 * Products Service
 * Handles all product-related API calls
 */
@Injectable({
  providedIn: 'root'
})
export class ProductsService extends BaseApiService {
  fetchProducts(forAdmin = false): Observable<Product[]> {
    return this.get<Product[]>(APP_CONSTANTS.API_ENDPOINTS.PRODUCTS);
  }

  getProduct(id: string): Observable<Product> {
    return this.get<Product>(APP_CONSTANTS.API_ENDPOINTS.PRODUCT_BY_ID(id));
  }

  createProduct(payload: Partial<Product>): Observable<Product> {
    return this.post<Product>(APP_CONSTANTS.API_ENDPOINTS.PRODUCTS, payload);
  }

  updateProduct(id: string, payload: Partial<Product>): Observable<Product> {
    return this.put<Product>(APP_CONSTANTS.API_ENDPOINTS.PRODUCT_BY_ID(id), payload);
  }

  deleteProduct(id: string): Observable<void> {
    return this.delete<void>(APP_CONSTANTS.API_ENDPOINTS.PRODUCT_BY_ID(id));
  }

  toggleProductActive(id: string): Observable<Product> {
    return this.put<Product>(APP_CONSTANTS.API_ENDPOINTS.PRODUCT_TOGGLE_ACTIVE(id), {});
  }
}


