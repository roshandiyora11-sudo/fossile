/**
 * Environment configuration for production
 */
export const environment = {
  production: true,
  apiUrl: '/api',
  appName: 'Aura Luxe',
  version: '1.0.0',
  enableLogging: false,
  enableErrorReporting: true,
  sessionTimeout: 30 * 60 * 1000, // 30 minutes
  userStatusCheckInterval: 10000, // 10 seconds
};


