import { AppEnvironment } from './environment.model';

/** Local development against the real backend (`npm run dev` in /backend, port 3000). */
export const environment: AppEnvironment = {
  production: false,
  apiBaseUrl: 'http://localhost:3000/api',
  mediaBaseUrl: 'http://localhost:3000',
  useMocks: false,
};
