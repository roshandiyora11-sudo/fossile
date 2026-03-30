import { Injectable } from '@angular/core';
import { ConfigService } from './config.service';

export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
}

/**
 * Logger Service
 * Centralized logging with clean error handling
 */
@Injectable({
  providedIn: 'root'
})
export class LoggerService {
  private logLevel: LogLevel;

  constructor(private configService: ConfigService) {
    this.logLevel = this.configService.isProduction
      ? LogLevel.ERROR
      : LogLevel.DEBUG;
  }

  debug(message: string, ...args: unknown[]): void {
    if (this.shouldLog(LogLevel.DEBUG)) {
      console.debug(`[DEBUG] ${message}`, ...args);
    }
  }

  info(message: string, ...args: unknown[]): void {
    if (this.shouldLog(LogLevel.INFO)) {
      console.info(`[INFO] ${message}`, ...args);
    }
  }

  warn(message: string, ...args: unknown[]): void {
    if (this.shouldLog(LogLevel.WARN)) {
      console.warn(`[WARN] ${message}`, ...args);
    }
  }

  /**
   * Improved error logger (NO duplicate logs)
   */
error(message: string, error?: any, extra?: any): void {
  if (this.shouldLog(LogLevel.ERROR)) {
    const finalMessage =
      error?.error?.message ||
      error?.message ||
      message ||
      'Something went wrong';

    console.error(`[ERROR] ${finalMessage}`, extra);
  }
}

  private shouldLog(level: LogLevel): boolean {
    return this.configService.enableLogging && level >= this.logLevel;
  }

  private reportError(message: string, error?: any): void {
    // Example integration (future)
    // Sentry.captureException(error);
    // LogRocket.captureException(error);
  }
}