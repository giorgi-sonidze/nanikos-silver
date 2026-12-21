import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import {
  ApplicationConfig,
  LOCALE_ID,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import {
  TitleStrategy,
  provideRouter,
  withComponentInputBinding,
  withInMemoryScrolling,
  withViewTransitions,
} from '@angular/router';

import { environment } from '../environments/environment';
import { routes } from './app.routes';
import { authInterceptor } from './core/interceptors/auth.interceptor';
import { mockBackendInterceptor } from './core/mocks/mock-backend.interceptor';
import { BrandTitleStrategy } from './core/services/title.strategy';
import { onPageTransition } from './core/utils/page-transition';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: 'top', anchorScrolling: 'enabled' }),
      withViewTransitions({ skipInitialTransition: true, onViewTransitionCreated: onPageTransition }),
    ),
    provideHttpClient(
      withFetch(),
      withInterceptors(
        environment.useMocks ? [authInterceptor, mockBackendInterceptor] : [authInterceptor],
      ),
    ),
    { provide: TitleStrategy, useClass: BrandTitleStrategy },
    { provide: LOCALE_ID, useValue: 'en-US' },
  ],
};
