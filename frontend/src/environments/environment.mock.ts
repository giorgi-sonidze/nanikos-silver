import { AppEnvironment } from './environment.model';

/**
 * Offline mode: every API call is answered by the in-memory mock backend
 * (src/app/core/mocks). Used only via `npm run start:mock`.
 */
export const environment: AppEnvironment = {
  production: false,
  apiBaseUrl: 'http://localhost:3000/api',
  mediaBaseUrl: 'http://localhost:3000',
  useMocks: true,
};
