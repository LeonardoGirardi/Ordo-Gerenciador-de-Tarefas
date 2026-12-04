import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import type { Task } from '../../core/models/task.model';
import { TaskService } from '../../core/services/task.service';
import { toIsoDate } from '../../core/utils/date.util';

@Component({
  selector: 'app-new-task-modal',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './new-task-modal.component.html',
  styleUrls: ['./new-task-modal.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NewTaskModalComponent {
  private readonly fb = inject(FormBuilder);
  private readonly taskService = inject(TaskService);

  readonly isOpen = input(false);
  readonly currentDate = input('');

  readonly taskCreated = output<Task>();
  readonly modalClosed = output<void>();

  // Bounds match the server-side schema, so validation agrees on both sides.
  readonly form = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(140)]],
    description: ['', [Validators.maxLength(2000)]],
  });

  readonly submitting = signal(false);
  readonly error = signal('');

  submit(): void {
    if (this.form.invalid || this.submitting()) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.error.set('');

    const { title, description } = this.form.getRawValue();

    this.taskService
      .create({
        title: title.trim(),
        description: description.trim(),
        status: 'todo',
        dueDate: this.currentDate() || toIsoDate(new Date()),
      })
      .subscribe({
        next: (task) => {
          this.taskCreated.emit(task);
          this.reset();
        },
        error: () => {
          this.submitting.set(false);
          this.error.set('Não foi possível criar a tarefa. Tente novamente.');
        },
      });
  }

  cancel(): void {
    this.reset();
    this.modalClosed.emit();
  }

  onBackdropClick(event: Event): void {
    if (event.target === event.currentTarget) this.cancel();
  }

  private reset(): void {
    this.form.reset();
    this.submitting.set(false);
    this.error.set('');
  }
}
