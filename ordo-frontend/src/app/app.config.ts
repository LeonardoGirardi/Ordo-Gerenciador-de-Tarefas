import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import {
  inject,
  provideAppInitializer,
  provideZoneChangeDetection,
  type ApplicationConfig,
} from '@angular/core';
import { provideRouter, withComponentInputBinding, withInMemoryScrolling } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { routes } from './app.routes';
import { authInterceptor } from './core/interceptors/auth.interceptor';
import { errorInterceptor } from './core/interceptors/error.interceptor';
import { AuthService } from './core/services/auth.service';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: 'top' }),
    ),
    provideHttpClient(
      withFetch(),
      // Order matters: errorInterceptor wraps authInterceptor, so a retried
      // request still gets the freshly issued token attached.
      withInterceptors([errorInterceptor, authInterceptor]),
    ),

    /**
     * The access token lives in memory, so a page reload starts with no
     * session. Trading the refresh cookie for a new token before the router
     * activates is what stops `authGuard` from bouncing a signed-in user to
     * the login page on every refresh.
     */
    provideAppInitializer(() => firstValueFrom(inject(AuthService).restoreSession())),
  ],
};
