import { AppEnvironment } from './environment.model';

/**
 * Production configuration.
 * Point `apiBaseUrl` / `mediaBaseUrl` at the deployed Express backend.
 */
export const environment: AppEnvironment = {
  production: true,
  apiBaseUrl: 'http://localhost:3000/api',
  mediaBaseUrl: 'http://localhost:3000',
  useMocks: false,
};
