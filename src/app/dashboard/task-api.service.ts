import { HttpClient } from '@angular/common/http';
import { inject, Injectable, InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import type { TaskApiModel } from '../models/task-api.models';

export const TASK_API_BASE_URL = new InjectionToken<string>('TASK_API_BASE_URL');
export const TASK_API_PAGE_SIZE = 20;

export interface TaskListResponse {
  tasks: TaskApiModel[];
  nextToken?: string;
}

@Injectable({ providedIn: 'root' })
export class TaskApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(TASK_API_BASE_URL);

  getTasks(limit = TASK_API_PAGE_SIZE, nextToken?: string): Observable<unknown> {
    const params = new URLSearchParams({ limit: String(limit) });
    if (nextToken) {
      params.set('nextToken', nextToken);
    }

    return this.http.get<unknown>(`${this.baseUrl}/tasks?${params.toString()}`);
  }

  getTask(id: string): Observable<unknown> {
    return this.http.get<unknown>(`${this.baseUrl}/tasks/${encodeURIComponent(id)}`);
  }

  createTask(task: TaskApiModel): Observable<unknown> {
    return this.http.post<unknown>(`${this.baseUrl}/tasks`, task);
  }

  updateTask(id: string, task: TaskApiModel): Observable<unknown> {
    return this.http.put<unknown>(
      `${this.baseUrl}/tasks/${encodeURIComponent(id)}`,
      task,
    );
  }

  deleteTask(id: string): Observable<unknown> {
    return this.http.delete<unknown>(`${this.baseUrl}/tasks/${encodeURIComponent(id)}`);
  }
}
