import { HttpClient, HttpContext, HttpContextToken } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { catchError, map, of, shareReplay, tap } from 'rxjs';
import type { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import type { Credentials, RegisterPayload, SessionResponse, User } from '../models/user.model';

/** Marks requests the error interceptor must not try to refresh. */
export const SKIP_AUTH_REFRESH = new HttpContextToken<boolean>(() => false);

export function skipAuthRefresh(): HttpContext {
  return new HttpContext().set(SKIP_AUTH_REFRESH, true);
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/auth`;

  /**
   * Held in memory only. A token in localStorage is readable by any injected
   * script; this one dies with the tab, and the httpOnly refresh cookie is
   * what survives a reload.
   */
  private accessToken: string | null = null;

  private readonly currentUser = signal<User | null>(null);
  readonly user = this.currentUser.asReadonly();
  readonly isAuthenticated = computed(() => this.currentUser() !== null);

  /** De-duplicates parallel refreshes when several requests 401 at once. */
  private refreshInFlight: Observable<SessionResponse> | null = null;

  getAccessToken(): string | null {
    return this.accessToken;
  }

  register(payload: RegisterPayload): Observable<User> {
    return this.http
      .post<{ user: User }>(`${this.baseUrl}/register`, payload)
      .pipe(map((res) => res.user));
  }

  login(credentials: Credentials): Observable<User> {
    return this.http
      .post<SessionResponse>(`${this.baseUrl}/login`, credentials, { withCredentials: true })
      .pipe(
        tap((session) => this.applySession(session)),
        map((session) => session.user),
      );
  }

  /**
   * Exchanges the refresh cookie for a new access token. Runs once at
   * bootstrap to restore a session after a reload, and again whenever a
   * request comes back 401.
   */
  refreshSession(): Observable<SessionResponse> {
    this.refreshInFlight ??= this.http
      .post<SessionResponse>(
        `${this.baseUrl}/refresh`,
        {},
        { withCredentials: true, context: skipAuthRefresh() },
      )
      .pipe(
        tap({
          next: (session) => this.applySession(session),
          finalize: () => (this.refreshInFlight = null),
        }),
        shareReplay(1),
      );

    return this.refreshInFlight;
  }

  /** Bootstrap hook: never rejects, so a signed-out visitor still boots. */
  restoreSession(): Observable<boolean> {
    return this.refreshSession().pipe(
      map(() => true),
      catchError(() => {
        this.clearSession();
        return of(false);
      }),
    );
  }

  logout(): Observable<void> {
    return this.http
      .post<void>(
        `${this.baseUrl}/logout`,
        {},
        { withCredentials: true, context: skipAuthRefresh() },
      )
      .pipe(
        // The local session must go even if the server call fails.
        catchError(() => of(undefined as void)),
        tap(() => this.clearSession()),
      );
  }

  updateCurrentUser(user: User): void {
    this.currentUser.set(user);
  }

  clearSession(): void {
    this.accessToken = null;
    this.refreshInFlight = null;
    this.currentUser.set(null);
  }

  private applySession(session: SessionResponse): void {
    this.accessToken = session.accessToken;
    this.currentUser.set(session.user);
  }
}
