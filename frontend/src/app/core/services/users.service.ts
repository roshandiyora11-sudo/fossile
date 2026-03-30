import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseApiService } from './base-api.service';
import { User } from '../models/user.model';
import { APP_CONSTANTS } from '../constants/app.constants';

export interface CreateAdminPayload {
  email: string;
  name?: string;
  password?: string;
}

/**
 * Users Service
 * Handles all user-related API calls (admins and customers)
 */
@Injectable({
  providedIn: 'root'
})
export class UsersService extends BaseApiService {
  // ==================== ADMINS ====================
  
  listAdmins(): Observable<User[]> {
    return this.get<User[]>(APP_CONSTANTS.API_ENDPOINTS.ADMINS);
  }

  createAdmin(payload: CreateAdminPayload): Observable<User> {
    return this.post<User>(APP_CONSTANTS.API_ENDPOINTS.ADMINS, payload);
  }

  updateAdmin(id: string, payload: Partial<User>): Observable<User> {
    return this.put<User>(APP_CONSTANTS.API_ENDPOINTS.ADMIN_BY_ID(id), payload);
  }

  deleteAdmin(id: string): Observable<void> {
    return this.delete<void>(APP_CONSTANTS.API_ENDPOINTS.ADMIN_BY_ID(id));
  }

  // ==================== CUSTOMERS ====================

  listCustomers(): Observable<User[]> {
    return this.get<User[]>(APP_CONSTANTS.API_ENDPOINTS.CUSTOMERS);
  }

  getCustomer(id: string): Observable<User> {
    return this.get<User>(APP_CONSTANTS.API_ENDPOINTS.CUSTOMER_BY_ID(id));
  }

  blockCustomer(id: string): Observable<void> {
    return this.post<void>(APP_CONSTANTS.API_ENDPOINTS.CUSTOMER_BLOCK(id), {});
  }

  unblockCustomer(id: string): Observable<void> {
    return this.post<void>(APP_CONSTANTS.API_ENDPOINTS.CUSTOMER_UNBLOCK(id), {});
  }

  deleteCustomer(id: string): Observable<void> {
    return this.delete<void>(APP_CONSTANTS.API_ENDPOINTS.CUSTOMER_BY_ID(id));
  }
}


