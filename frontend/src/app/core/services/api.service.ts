import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { Product } from '../models/product.model';
import { User } from '../models/user.model';
import { Order } from '../models/order.model';
import { Category } from '../models/category.model';
import { SupportTicket } from '../models/support-ticket.model';

/**
 * API Service
 * Centralized HTTP service for all API calls
 * Provides typed interfaces and error handling
 */
@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private readonly apiUrl = '/api';

  constructor(private http: HttpClient) {}

  // ==================== PRODUCTS ====================
  
  fetchProducts(forAdmin = false): Observable<Product[]> {
    return this.http.get<Product[]>(`${this.apiUrl}/products`)
      .pipe(catchError(this.handleError));
  }

  uploadProductImage(file: File): Observable<{ filename: string }> {
    const formData = new FormData();
    formData.append('image', file);
    return this.http.post<{ filename: string; url: string }>(`${this.apiUrl}/upload-image`, formData)
      .pipe(catchError(this.handleError));
  }

  getProduct(id: string): Observable<Product> {
    return this.http.get<Product>(`${this.apiUrl}/products/${id}`)
      .pipe(catchError(this.handleError));
  }

  createProduct(payload: Partial<Product>): Observable<Product> {
    return this.http.post<Product>(`${this.apiUrl}/products`, payload)
      .pipe(catchError(this.handleError));
  }

  updateProduct(id: string, payload: Partial<Product>): Observable<Product> {
    return this.http.put<Product>(`${this.apiUrl}/products/${id}`, payload)
      .pipe(catchError(this.handleError));
  }

  deleteProduct(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/products/${id}`)
      .pipe(catchError(this.handleError));
  }

  toggleProductActive(id: string): Observable<Product> {
    return this.http.put<Product>(`${this.apiUrl}/products/${id}/toggle-active`, {})
      .pipe(catchError(this.handleError));
  }

  // ==================== AUTHENTICATION ====================

  login(payload: { email: string; password: string }): Observable<{ token: string; user: User }> {
    return this.http.post<{ token: string; user: User }>(`${this.apiUrl}/auth/login`, payload)
      .pipe(catchError((error: HttpErrorResponse) => {
        const message = error.error?.message || 'Invalid email or password';
        return throwError(() => new Error(message));
      }));
  }

  register(payload: { email: string; password: string; name?: string }): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.apiUrl}/auth/register`, payload)
      .pipe(catchError(this.handleError));
  }

  checkUserStatus(): Observable<{ isBlocked: boolean; email?: string }> {
    return this.http.get<{ isBlocked: boolean; email?: string }>(`${this.apiUrl}/auth/check-status`)
      .pipe(catchError((error: HttpErrorResponse) => {
        if (error.status === 401) {
          return throwError(() => ({ isBlocked: false, loggedOut: true }));
        }
        return throwError(() => ({ isBlocked: false }));
      }));
  }

  // ==================== ADMINS ====================

  listAdmins(): Observable<User[]> {
    return this.http.get<User[]>(`${this.apiUrl}/admins`)
      .pipe(catchError(this.handleError));
  }

  createAdmin(payload: { email: string; name?: string; password?: string }): Observable<User> {
    return this.http.post<User>(`${this.apiUrl}/admins`, payload)
      .pipe(catchError(this.handleError));
  }

  updateAdmin(id: string, payload: Partial<User>): Observable<User> {
    return this.http.put<User>(`${this.apiUrl}/admins/${id}`, payload)
      .pipe(catchError(this.handleError));
  }

  deleteAdmin(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/admins/${id}`)
      .pipe(catchError(this.handleError));
  }

  // ==================== CUSTOMERS ====================

  listCustomers(): Observable<User[]> {
    return this.http.get<User[]>(`${this.apiUrl}/customers`)
      .pipe(catchError(this.handleError));
  }

  getCustomer(id: string): Observable<User> {
    return this.http.get<User>(`${this.apiUrl}/customers/${id}`)
      .pipe(catchError(this.handleError));
  }

  blockCustomer(id: string): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/customers/${id}/block`, {})
      .pipe(catchError(this.handleError));
  }

  unblockCustomer(id: string): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/customers/${id}/unblock`, {})
      .pipe(catchError(this.handleError));
  }

  deleteCustomer(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/customers/${id}`)
      .pipe(catchError(this.handleError));
  }

  // ==================== CATEGORIES ====================

  listCategories(): Observable<Category[]> {
    return this.http.get<Category[]>(`${this.apiUrl}/categories`)
      .pipe(catchError(this.handleError));
  }

  resetCategories(): Observable<Category[]> {
    return this.http.post<Category[]>(`${this.apiUrl}/categories/reset`, {})
      .pipe(catchError(this.handleError));
  }

  createCategory(name: string): Observable<Category> {
    return this.http.post<Category>(`${this.apiUrl}/categories`, { name })
      .pipe(catchError((error: HttpErrorResponse) => {
        const message = error.error?.message || 'Failed to create category';
        return throwError(() => new Error(message));
      }));
  }

  updateCategory(id: string, name: string): Observable<Category> {
    return this.http.put<Category>(`${this.apiUrl}/categories/${id}`, { name })
      .pipe(catchError((error: HttpErrorResponse) => {
        const message = error.error?.message || 'Failed to update category';
        return throwError(() => new Error(message));
      }));
  }

  deleteCategory(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/categories/${id}`)
      .pipe(catchError((error: HttpErrorResponse) => {
        const message = error.error?.message || 'Failed to delete category';
        return throwError(() => new Error(message));
      }));
  }

  // ==================== ORDERS ====================

  createOrder(payload: { items: Order['items']; total: number; userEmail?: string; userName?: string }): Observable<Order> {
    return this.http.post<Order>(`${this.apiUrl}/orders`, payload)
      .pipe(catchError(this.handleError));
  }

  fetchOrders(): Observable<Order[]> {
    return this.http.get<Order[]>(`${this.apiUrl}/orders`)
      .pipe(catchError(this.handleError));
  }

  fetchUserOrders(userEmail: string): Observable<Order[]> {
    return this.http.get<Order[]>(`${this.apiUrl}/orders?userEmail=${encodeURIComponent(userEmail)}`)
      .pipe(catchError(this.handleError));
  }

  updateOrderStatus(id: string, status: string, itemIndex?: number): Observable<Order> {
    return this.http.put<Order>(`${this.apiUrl}/orders/${id}`, { status, itemIndex })
      .pipe(catchError((error: HttpErrorResponse) => {
        const message = error.error?.message || 'Failed to update order status';
        return throwError(() => new Error(message));
      }));
  }

  deleteOrder(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/orders/${id}`)
      .pipe(catchError(this.handleError));
  }

  // ==================== SUPPORT TICKETS ====================

  createSupportTicket(payload: { userEmail?: string; userName?: string; message: string }): Observable<SupportTicket> {
    return this.http.post<SupportTicket>(`${this.apiUrl}/support`, payload)
      .pipe(catchError((error: HttpErrorResponse) => {
        const message = error.error?.message || 'Failed to submit support request';
        return throwError(() => new Error(message));
      }));
  }

  listSupportTickets(): Observable<SupportTicket[]> {
    return this.http.get<SupportTicket[]>(`${this.apiUrl}/support`)
      .pipe(catchError(this.handleError));
  }

  updateSupportTicket(id: string, payload: { status: string }): Observable<SupportTicket> {
    return this.http.put<SupportTicket>(`${this.apiUrl}/support/${id}`, payload)
      .pipe(catchError((error: HttpErrorResponse) => {
        const message = error.error?.message || 'Failed to update ticket';
        return throwError(() => new Error(message));
      }));
  }

  deleteSupportTicket(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/support/${id}`)
      .pipe(catchError(this.handleError));
  }

  deleteAllSupportTickets(): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/support`)
      .pipe(catchError((error: HttpErrorResponse) => {
        const message = error.error?.message || 'Failed to delete all tickets';
        return throwError(() => new Error(message));
      }));
  }

  // ==================== PRIVATE HELPERS ====================

  private handleError = (error: HttpErrorResponse): Observable<never> => {
    let errorMessage = 'An unknown error occurred';
    
    if (error.error instanceof ErrorEvent) {
      errorMessage = `Error: ${error.error.message}`;
    } else {
      errorMessage = error.error?.message || `Error Code: ${error.status}\nMessage: ${error.message}`;
    }
    
    console.error('API Error:', errorMessage);
    return throwError(() => new Error(errorMessage));
  };
}

