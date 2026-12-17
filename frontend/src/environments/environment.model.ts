export interface AppEnvironment {
  production: boolean;
  /** Base URL of the Express API, including the `/api` prefix. */
  apiBaseUrl: string;
  /** Origin that serves `/uploads/*` product images. */
  mediaBaseUrl: string;
  /** When true, HTTP calls are served by the mock backend interceptor. */
  useMocks: boolean;
}
