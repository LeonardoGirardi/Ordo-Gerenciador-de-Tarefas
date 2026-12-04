/**
 * The API is reached through a relative path: in development the Angular dev
 * server proxies /api to the backend, and in production nginx proxies it. That
 * keeps the browser on a single origin, which is what lets the refresh cookie
 * work without CORS credentials.
 */
export const environment = {
  production: false,
  apiBaseUrl: '/api',
} as const;
