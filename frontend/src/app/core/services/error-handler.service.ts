import { Injectable } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { LoggerService } from './logger.service';

export interface AppError {
  message: string;
  code?: string;
  statusCode?: number;
  timestamp: Date;
}

/**
 * Error Handler Service
 * Centralized error handling and formatting
 */
@Injectable({
  providedIn: 'root'
})
export class ErrorHandlerService {
  constructor(private logger: LoggerService) {}

  handleHttpError(error: HttpErrorResponse): AppError {
    let message = 'An unknown error occurred';
    let statusCode: number | undefined;

    if (error.error instanceof ErrorEvent) {
      // Client-side error
      message = `Error: ${error.error.message}`;
    } else {
      // Server-side error
      statusCode = error.status;
      message = error.error?.message || error.message || `Error Code: ${error.status}`;
      
      // Handle specific status codes
      switch (error.status) {
        case 400:
          message = error.error?.message || 'Bad request. Please check your input.';
          break;
        case 401:
          message = 'Unauthorized. Please login again.';
          break;
        case 403:
          // Prefer backend-provided message (e.g. "Your account has been blocked by admin.")
          message = error.error?.message || 'Forbidden. You do not have permission to access this resource.';
          break;
        case 404:
          message = 'Resource not found.';
          break;
        case 500:
          message = 'Internal server error. Please try again later.';
          break;
        case 503:
          message = 'Service unavailable. Please try again later.';
          break;
      }
    }

    const appError: AppError = {
      message,
      statusCode,
      timestamp: new Date(),
    };

    this.logger.error('HTTP Error', error, appError);

    return appError;
  }

  handleGenericError(error: Error | unknown): AppError {
    const message = error instanceof Error ? error.message : 'An unknown error occurred';
    
    const appError: AppError = {
      message,
      timestamp: new Date(),
    };

    this.logger.error('Generic Error', error, appError);

    return appError;
  }

  getErrorMessage(error: AppError | HttpErrorResponse | Error | unknown): string {
    if (error instanceof HttpErrorResponse) {
      return this.handleHttpError(error).message;
    }
    
    if (error instanceof Error) {
      return error.message;
    }

    if (this.isAppError(error)) {
      return error.message;
    }

    return 'An unknown error occurred';
  }

  private isAppError(error: unknown): error is AppError {
    return (
      typeof error === 'object' &&
      error !== null &&
      'message' in error &&
      'timestamp' in error
    );
  }
}


