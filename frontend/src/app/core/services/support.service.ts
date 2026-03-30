import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseApiService } from './base-api.service';
import { SupportTicket } from '../models/support-ticket.model';
import { APP_CONSTANTS } from '../constants/app.constants';

export interface CreateSupportTicketPayload {
  userEmail?: string;
  userName?: string;
  message: string;
}

/**
 * Support Service
 * Handles all support ticket-related API calls
 */
@Injectable({
  providedIn: 'root'
})
export class SupportService extends BaseApiService {
  createSupportTicket(payload: CreateSupportTicketPayload): Observable<SupportTicket> {
    return this.post<SupportTicket>(APP_CONSTANTS.API_ENDPOINTS.SUPPORT, payload);
  }

  listSupportTickets(): Observable<SupportTicket[]> {
    return this.get<SupportTicket[]>(APP_CONSTANTS.API_ENDPOINTS.SUPPORT);
  }

  updateSupportTicket(id: string, payload: { status: string }): Observable<SupportTicket> {
    return this.put<SupportTicket>(APP_CONSTANTS.API_ENDPOINTS.SUPPORT_BY_ID(id), payload);
  }

  deleteSupportTicket(id: string): Observable<void> {
    return this.delete<void>(APP_CONSTANTS.API_ENDPOINTS.SUPPORT_BY_ID(id));
  }

  deleteAllSupportTickets(): Observable<void> {
    return this.delete<void>(APP_CONSTANTS.API_ENDPOINTS.SUPPORT);
  }
}


