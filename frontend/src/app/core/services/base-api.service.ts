import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { ConfigService } from './config.service';
import { ErrorHandlerService } from './error-handler.service';
import { LoggerService } from './logger.service';

/**
 * Base API Service
 * Provides common HTTP functionality for all API services
 */
@Injectable({
  providedIn: 'root'
})
export abstract class BaseApiService {
  protected readonly apiUrl: string;

  constructor(
    protected http: HttpClient,
    protected config: ConfigService,
    protected errorHandler: ErrorHandlerService,
    protected logger: LoggerService
  ) {
    this.apiUrl = config.apiUrl;
  }

  /**
   * Generic GET request
   */
  protected get<T>(endpoint: string): Observable<T> {
    const url = `${this.apiUrl}${endpoint}`;
    this.logger.debug(`GET ${url}`);
    
    return this.http.get<T>(url).pipe(
      catchError((error: HttpErrorResponse) => {
        const appError = this.errorHandler.handleHttpError(error);
        return throwError(() => appError);
      })
    );
  }

  /**
   * Generic POST request
   */
  protected post<T>(endpoint: string, body: unknown): Observable<T> {
    const url = `${this.apiUrl}${endpoint}`;
    this.logger.debug(`POST ${url}`, body);
    
    return this.http.post<T>(url, body).pipe(
      catchError((error: HttpErrorResponse) => {
        const appError = this.errorHandler.handleHttpError(error);
        return throwError(() => appError);
      })
    );
  }

  /**
   * Generic PUT request
   */
  protected put<T>(endpoint: string, body: unknown): Observable<T> {
    const url = `${this.apiUrl}${endpoint}`;
    this.logger.debug(`PUT ${url}`, body);
    
    return this.http.put<T>(url, body).pipe(
      catchError((error: HttpErrorResponse) => {
        const appError = this.errorHandler.handleHttpError(error);
        return throwError(() => appError);
      })
    );
  }

  /**
   * Generic DELETE request
   */
  protected delete<T>(endpoint: string): Observable<T> {
    const url = `${this.apiUrl}${endpoint}`;
    this.logger.debug(`DELETE ${url}`);
    
    return this.http.delete<T>(url).pipe(
      catchError((error: HttpErrorResponse) => {
        const appError = this.errorHandler.handleHttpError(error);
        return throwError(() => appError);
      })
    );
  }
}


