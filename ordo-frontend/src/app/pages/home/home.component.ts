import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import type { Task } from '../../core/models/task.model';
import { AuthService } from '../../core/services/auth.service';
import { TaskService } from '../../core/services/task.service';
import { formatIsoDate, toIsoDate } from '../../core/utils/date.util';

@Component({
  selector: 'app-home',
  standalone: true,
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeComponent {
  private readonly router = inject(Router);
  private readonly taskService = inject(TaskService);
  private readonly auth = inject(AuthService);

  readonly currentDate = signal(toIsoDate(new Date()));
  readonly tasks = signal<readonly Task[]>([]);
  readonly loading = signal(true);

  readonly userName = computed(() => this.auth.user()?.name ?? '');
  readonly formattedDate = computed(() => formatIsoDate(this.currentDate()));

  // Derived from one source of truth, so the counters cannot drift apart.
  readonly counts = computed(() => {
    const tasks = this.tasks();
    const todo = tasks.filter((task) => task.status === 'todo').length;
    const inProgress = tasks.filter((task) => task.status === 'in-progress').length;
    const completed = tasks.filter((task) => task.status === 'completed').length;

    return {
      todo,
      inProgress,
      completed,
      total: tasks.length,
      progress: tasks.length > 0 ? Math.round((completed / tasks.length) * 100) : 0,
    };
  });

  constructor() {
    this.taskService.list({ date: this.currentDate() }).subscribe({
      next: (tasks) => {
        this.tasks.set(tasks);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  goToBoard(): void {
    void this.router.navigate(['/kanban'], { queryParams: { date: this.currentDate() } });
  }

  goToCalendar(): void {
    void this.router.navigate(['/calendar']);
  }
}
