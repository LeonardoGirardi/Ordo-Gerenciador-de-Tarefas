import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { NewTaskModalComponent } from '../../components/new-task-modal/new-task-modal.component';
import { STATUS_LABELS, type Task, type TaskStatus } from '../../core/models/task.model';
import { TaskService } from '../../core/services/task.service';
import { formatIsoDate, toIsoDate } from '../../core/utils/date.util';

interface BoardColumn {
  status: TaskStatus;
  label: string;
  icon: string;
  headerClass: string;
  badgeClass: string;
  moveButtonClass: string;
  moveIcon: string;
  emptyIcon: string;
  emptyText: string;
}

/** The status a card advances to when its move button is pressed. */
const NEXT_STATUS: Record<TaskStatus, TaskStatus> = {
  todo: 'in-progress',
  'in-progress': 'completed',
  completed: 'todo',
};

@Component({
  selector: 'app-kanban',
  standalone: true,
  imports: [NewTaskModalComponent],
  templateUrl: './kanban.component.html',
  styleUrls: ['./kanban.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class KanbanComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly taskService = inject(TaskService);

  /** Three near-identical columns used to be copy-pasted in the template. */
  readonly columns: readonly BoardColumn[] = [
    {
      status: 'todo',
      label: STATUS_LABELS.todo,
      icon: 'fas fa-clock',
      headerClass: 'text-primary',
      badgeClass: 'bg-primary',
      moveButtonClass: 'btn-outline-warning',
      moveIcon: 'fas fa-arrow-right',
      emptyIcon: 'fas fa-clipboard-list',
      emptyText: 'Nenhuma tarefa pendente',
    },
    {
      status: 'in-progress',
      label: STATUS_LABELS['in-progress'],
      icon: 'fas fa-play',
      headerClass: 'text-warning',
      badgeClass: 'bg-warning',
      moveButtonClass: 'btn-outline-success',
      moveIcon: 'fas fa-arrow-right',
      emptyIcon: 'fas fa-spinner',
      emptyText: 'Nenhuma tarefa em progresso',
    },
    {
      status: 'completed',
      label: STATUS_LABELS.completed,
      icon: 'fas fa-check',
      headerClass: 'text-success',
      badgeClass: 'bg-success',
      moveButtonClass: 'btn-outline-primary',
      moveIcon: 'fas fa-redo',
      emptyIcon: 'fas fa-check-circle',
      emptyText: 'Nenhuma tarefa concluída',
    },
  ];

  readonly currentDate = signal(toIsoDate(new Date()));
  readonly tasks = signal<readonly Task[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly modalOpen = signal(false);

  readonly formattedDate = computed(() => formatIsoDate(this.currentDate()));

  private readonly byStatus = computed(() => {
    const groups: Record<TaskStatus, Task[]> = { todo: [], 'in-progress': [], completed: [] };
    for (const task of this.tasks()) {
      groups[task.status].push(task);
    }
    return groups;
  });

  constructor() {
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      this.currentDate.set(params.get('date') ?? toIsoDate(new Date()));
      this.loadTasks();
    });
  }

  tasksFor(status: TaskStatus): Task[] {
    return this.byStatus()[status];
  }

  nextStatusLabel(status: TaskStatus): string {
    return STATUS_LABELS[NEXT_STATUS[status]];
  }

  loadTasks(): void {
    this.loading.set(true);
    this.error.set('');

    this.taskService.list({ date: this.currentDate() }).subscribe({
      next: (tasks) => {
        this.tasks.set(tasks);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Não foi possível carregar as tarefas.');
        this.loading.set(false);
      },
    });
  }

  moveTask(task: Task): void {
    const status = NEXT_STATUS[task.status];

    this.taskService.update(task.id, { status }).subscribe({
      // Patch in place from the server's response: no refetch, no flicker.
      next: (updated) =>
        this.tasks.update((tasks) => tasks.map((t) => (t.id === updated.id ? updated : t))),
      error: () => this.error.set('Não foi possível mover a tarefa.'),
    });
  }

  deleteTask(task: Task): void {
    if (!confirm(`Excluir a tarefa "${task.title}"?`)) return;

    this.taskService.remove(task.id).subscribe({
      next: () => this.tasks.update((tasks) => tasks.filter((t) => t.id !== task.id)),
      error: () => this.error.set('Não foi possível excluir a tarefa.'),
    });
  }

  openModal(): void {
    this.modalOpen.set(true);
  }

  onTaskCreated(task: Task): void {
    this.tasks.update((tasks) => [...tasks, task]);
    this.modalOpen.set(false);
  }

  closeModal(): void {
    this.modalOpen.set(false);
  }
}
