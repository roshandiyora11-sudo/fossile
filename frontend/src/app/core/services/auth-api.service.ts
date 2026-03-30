import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseApiService } from './base-api.service';
import { User } from '../models/user.model';
import { APP_CONSTANTS } from '../constants/app.constants';

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  name?: string;
}

export interface LoginResponse {
  token: string;
  user: User;
}

export interface RegisterResponse {
  message: string;
}

export interface UserStatusResponse {
  isBlocked: boolean;
  email?: string;
}

/**
 * Auth API Service
 * Handles authentication-related API calls
 */
@Injectable({
  providedIn: 'root'
})
export class AuthApiService extends BaseApiService {
  login(payload: LoginPayload): Observable<LoginResponse> {
    return this.post<LoginResponse>(APP_CONSTANTS.API_ENDPOINTS.AUTH_LOGIN, payload);
  }

  register(payload: RegisterPayload): Observable<RegisterResponse> {
    return this.post<RegisterResponse>(APP_CONSTANTS.API_ENDPOINTS.AUTH_REGISTER, payload);
  }

  checkUserStatus(): Observable<UserStatusResponse> {
    return this.get<UserStatusResponse>(APP_CONSTANTS.API_ENDPOINTS.AUTH_CHECK_STATUS);
  }
}


