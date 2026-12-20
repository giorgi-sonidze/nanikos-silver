import { AppEnvironment } from './environment.model';

/**
 * Local development against the real backend (`npm run dev` in /backend, port 3000).
 * URLs are relative: the dev server forwards `/api` and `/uploads` to the backend
 * (proxy.conf.json), so the same build works on this machine and on a phone.
 */
export const environment: AppEnvironment = {
  production: false,
  apiBaseUrl: '/api',
  mediaBaseUrl: '',
  useMocks: false,
};
