import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, tap } from 'rxjs';
import type { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import type { User } from '../models/user.model';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly baseUrl = `${environment.apiBaseUrl}/users`;

  updateName(name: string): Observable<User> {
    return this.http.patch<{ user: User }>(`${this.baseUrl}/me`, { name }).pipe(
      map((res) => res.user),
      // Keep the signal, and therefore the navbar, in step with the server.
      tap((user) => this.auth.updateCurrentUser(user)),
    );
  }

  /**
   * The server revokes every refresh token on success, so the local session is
   * dropped too and the user signs in again with the new password.
   */
  updatePassword(currentPassword: string, newPassword: string): Observable<void> {
    return this.http
      .patch<void>(`${this.baseUrl}/me/password`, { currentPassword, newPassword })
      .pipe(tap(() => this.auth.clearSession()));
  }
}
