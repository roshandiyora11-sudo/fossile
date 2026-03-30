import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseApiService } from './base-api.service';
import { Order } from '../models/order.model';
import { APP_CONSTANTS } from '../constants/app.constants';

export interface CreateOrderPayload {
  items: Order['items'];
  total: number;
  userEmail?: string;
  userName?: string;
}

/**
 * Orders Service
 * Handles all order-related API calls
 */
@Injectable({
  providedIn: 'root'
})
export class OrdersService extends BaseApiService {
  createOrder(payload: CreateOrderPayload): Observable<Order> {
    return this.post<Order>(APP_CONSTANTS.API_ENDPOINTS.ORDERS, payload);
  }

  fetchOrders(): Observable<Order[]> {
    return this.get<Order[]>(APP_CONSTANTS.API_ENDPOINTS.ORDERS);
  }

  fetchUserOrders(userEmail: string): Observable<Order[]> {
    const endpoint = `${APP_CONSTANTS.API_ENDPOINTS.ORDERS}?userEmail=${encodeURIComponent(userEmail)}`;
    return this.get<Order[]>(endpoint);
  }

  updateOrderStatus(id: string, status: string, itemIndex?: number): Observable<Order> {
    return this.put<Order>(APP_CONSTANTS.API_ENDPOINTS.ORDER_BY_ID(id), { status, itemIndex });
  }

  deleteOrder(id: string): Observable<void> {
    return this.delete<void>(APP_CONSTANTS.API_ENDPOINTS.ORDER_BY_ID(id));
  }
}


