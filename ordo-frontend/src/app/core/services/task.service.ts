import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map } from 'rxjs';
import type { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import type {
  CreateTaskPayload,
  Task,
  TaskFilters,
  UpdateTaskPayload,
} from '../models/task.model';

@Injectable({ providedIn: 'root' })
export class TaskService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/tasks`;

  list(filters: TaskFilters = {}): Observable<Task[]> {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(filters)) {
      if (value) params = params.set(key, value);
    }

    return this.http
      .get<{ tasks: Task[] }>(this.baseUrl, { params })
      .pipe(map((res) => res.tasks));
  }

  getById(id: number): Observable<Task> {
    return this.http.get<{ task: Task }>(`${this.baseUrl}/${id}`).pipe(map((res) => res.task));
  }

  create(payload: CreateTaskPayload): Observable<Task> {
    return this.http.post<{ task: Task }>(this.baseUrl, payload).pipe(map((res) => res.task));
  }

  update(id: number, payload: UpdateTaskPayload): Observable<Task> {
    return this.http
      .patch<{ task: Task }>(`${this.baseUrl}/${id}`, payload)
      .pipe(map((res) => res.task));
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
