import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';

/**
 * Configuration Service
 * Provides access to environment configuration
 */
@Injectable({
  providedIn: 'root'
})
export class ConfigService {
  readonly apiUrl = environment.apiUrl;
  readonly appName = environment.appName;
  readonly version = environment.version;
  readonly enableLogging = environment.enableLogging;
  readonly enableErrorReporting = environment.enableErrorReporting;
  readonly sessionTimeout = environment.sessionTimeout;
  readonly userStatusCheckInterval = environment.userStatusCheckInterval;
  readonly isProduction = environment.production;

  constructor() {}
}


