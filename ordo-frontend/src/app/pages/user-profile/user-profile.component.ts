import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { UserService } from '../../core/services/user.service';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './user-profile.component.html',
  styleUrls: ['./user-profile.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserProfileComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly users = inject(UserService);
  private readonly router = inject(Router);

  readonly email = computed(() => this.auth.user()?.email ?? '');

  readonly nameForm = this.fb.nonNullable.group({
    name: [
      this.auth.user()?.name ?? '',
      [Validators.required, Validators.minLength(2), Validators.maxLength(120)],
    ],
  });

  readonly passwordForm = this.fb.nonNullable.group({
    currentPassword: ['', [Validators.required]],
    newPassword: ['', [Validators.required, Validators.minLength(8)]],
  });

  readonly nameFeedback = signal<{ type: 'success' | 'error'; text: string } | null>(null);
  readonly passwordFeedback = signal<{ type: 'success' | 'error'; text: string } | null>(null);
  readonly savingName = signal(false);
  readonly savingPassword = signal(false);

  submitName(): void {
    if (this.nameForm.invalid || this.savingName()) {
      this.nameForm.markAllAsTouched();
      return;
    }

    this.savingName.set(true);
    this.nameFeedback.set(null);

    this.users.updateName(this.nameForm.getRawValue().name).subscribe({
      next: () => {
        this.savingName.set(false);
        this.nameFeedback.set({ type: 'success', text: 'Nome atualizado com sucesso.' });
      },
      error: () => {
        this.savingName.set(false);
        this.nameFeedback.set({ type: 'error', text: 'Não foi possível atualizar o nome.' });
      },
    });
  }

  submitPassword(): void {
    if (this.passwordForm.invalid || this.savingPassword()) {
      this.passwordForm.markAllAsTouched();
      return;
    }

    this.savingPassword.set(true);
    this.passwordFeedback.set(null);

    const { currentPassword, newPassword } = this.passwordForm.getRawValue();

    this.users.updatePassword(currentPassword, newPassword).subscribe({
      next: () => {
        // The server revoked every session, this one included: sign in again.
        this.savingPassword.set(false);
        void this.router.navigate(['/login'], { queryParams: { passwordChanged: '1' } });
      },
      error: (err: unknown) => {
        this.savingPassword.set(false);
        this.passwordFeedback.set({
          type: 'error',
          text:
            err instanceof HttpErrorResponse && err.status === 401
              ? 'A senha atual está incorreta.'
              : 'Não foi possível atualizar a senha.',
        });
      },
    });
  }
}
