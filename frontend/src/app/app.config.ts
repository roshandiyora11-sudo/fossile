import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withPreloading, PreloadAllModules } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';

import { routes } from './app.routes';
import { authInterceptor } from './core/interceptors/auth.interceptor';
import { errorInterceptor } from './core/interceptors/error.interceptor';
import { loadingInterceptor } from './core/interceptors/loading.interceptor';

/**
 * Application Configuration
 * Enterprise-level configuration with performance optimizations
 */
export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withPreloading(PreloadAllModules) // Preload all lazy-loaded modules
    ),
    provideHttpClient(
      withInterceptors([
        authInterceptor,    // Add JWT token to requests
        loadingInterceptor,  // Manage loading state
        errorInterceptor    // Handle errors globally
      ])
    )
  ]
};
