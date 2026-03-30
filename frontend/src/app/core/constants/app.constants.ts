/**
 * Application-wide constants
 */
export const APP_CONSTANTS = {
  STORAGE_KEYS: {
    TOKEN: 'token',
    USER: 'user',
    CART: 'cart',
    SESSION_INITIALIZED: 'sessionInitialized',
    BLOCKED_USER_EMAIL: 'blockedUserEmail',
  },
  ROUTES: {
    HOME: '/',
    LOGIN: '/login',
    REGISTER: '/register',
    CART: '/cart',
    PROFILE: '/profile',
    ORDERS: '/orders',
    CONTACT: '/contact',
    ADMIN: '/admin',
    PRODUCT: '/product',
  },
  API_ENDPOINTS: {
    PRODUCTS: '/products',
    PRODUCT_BY_ID: (id: string) => `/products/${id}`,
    PRODUCT_TOGGLE_ACTIVE: (id: string) => `/products/${id}/toggle-active`,
    AUTH_LOGIN: '/auth/login',
    AUTH_REGISTER: '/auth/register',
    AUTH_CHECK_STATUS: '/auth/check-status',
    ADMINS: '/admins',
    ADMIN_BY_ID: (id: string) => `/admins/${id}`,
    CUSTOMERS: '/customers',
    CUSTOMER_BY_ID: (id: string) => `/customers/${id}`,
    CUSTOMER_BLOCK: (id: string) => `/customers/${id}/block`,
    CUSTOMER_UNBLOCK: (id: string) => `/customers/${id}/unblock`,
    CATEGORIES: '/categories',
    CATEGORY_BY_ID: (id: string) => `/categories/${id}`,
    ORDERS: '/orders',
    ORDER_BY_ID: (id: string) => `/orders/${id}`,
    SUPPORT: '/support',
    SUPPORT_BY_ID: (id: string) => `/support/${id}`,
  },
  VALIDATION: {
    EMAIL_PATTERN: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    MIN_PASSWORD_LENGTH: 6,
    MIN_NAME_LENGTH: 2,
    MAX_NAME_LENGTH: 50,
  },
  TOAST: {
    DEFAULT_DURATION: 3000,
    SUCCESS_DURATION: 2500,
    ERROR_DURATION: 4000,
  },
} as const;


