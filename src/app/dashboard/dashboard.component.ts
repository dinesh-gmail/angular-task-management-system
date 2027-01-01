import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { RouterLink } from '@angular/router';
import { AppFooterComponent } from '../layout/app-footer.component';
import { AppHeaderComponent } from '../layout/app-header.component';
import { AuthService } from '../auth/services/auth.service';
import type {
  DashboardProject,
  DashboardTask,
  TaskFilter,
} from '../models/dashboard.models';
import type { TaskApiModel } from '../models/task-api.models';
import { TaskApiService } from './task-api.service';
import { AddTaskDialogComponent, AddTaskDialogResult } from './add-task-dialog.component';

@Component({
  imports: [
    AppFooterComponent,
    AppHeaderComponent,
    MatButtonModule,
    MatCheckboxModule,
    MatDialogModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    RouterLink,
  ],
  selector: 'app-dashboard',
  styleUrl: './dashboard.component.css',
  templateUrl: './dashboard.component.html',
})
export class DashboardComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly taskApi = inject(TaskApiService);
  private readonly dialog = inject(MatDialog);
  protected readonly firstName = computed(
    () => this.authService.user()?.fullName.trim().split(/\s+/)[0] ?? 'there',
  );

  protected readonly dateLabel = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(new Date());

  protected readonly tasks = signal<DashboardTask[]>([]);
  protected readonly taskFilter = signal<TaskFilter>('all');
  protected readonly resourceFields = computed(() => {
    const fields = new Set<string>();
    for (const task of this.tasks()) {
      for (const key of Object.keys(task.resource)) {
        if (key !== 'id' && key !== 'taskId') {
          fields.add(key);
        }
      }
    }
    return [...fields];
  });
  protected readonly pageSize = 20;
  protected readonly currentPage = signal(1);
  protected readonly nextToken = signal<string | undefined>(undefined);
  protected readonly pageTokens = signal<Array<string | undefined>>([undefined]);
  protected readonly hasNextPage = computed(() => Boolean(this.nextToken()));
  protected readonly pageRange = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize + 1;
    const count = this.tasks().length;
    return count === 0 ? '0 items' : `${start}-${start + count - 1}`;
  });
  protected readonly visibleTasks = computed(() => {
    const tasks = this.tasks();
    switch (this.taskFilter()) {
      case 'today':
        return tasks.filter((task) => task.due === 'Today' && !task.completed);
      case 'completed':
        return tasks.filter((task) => task.completed);
      default:
        return tasks;
    }
  });
  protected readonly stats = computed(() => {
    const tasks = this.tasks();
    return [
      {
        label: 'Open tasks',
        value: tasks.filter((task) => !task.completed).length,
        note: 'Across all your projects',
        icon: 'checklist',
        tone: 'ocean',
      },
      {
        label: 'Due today',
        value: tasks.filter((task) => task.due === 'Today' && !task.completed).length,
        note: 'A good day to make progress',
        icon: 'today',
        tone: 'aqua',
      },
      {
        label: 'Completed',
        value: tasks.filter((task) => task.completed).length,
        note: 'You’re building momentum',
        icon: 'task_alt',
        tone: 'violet',
      },
      {
        label: 'Overdue',
        value: tasks.filter((task) => task.overdue && !task.completed).length,
        note: 'Ready for a quick review',
        icon: 'schedule',
        tone: 'coral',
      },
    ];
  });
  protected readonly projects: DashboardProject[] = [
    { name: 'Product launch', detail: '8 of 12 tasks', progress: 68, tone: 'ocean' },
    { name: 'Mobile app', detail: '5 of 9 tasks', progress: 54, tone: 'aqua' },
    { name: 'Product design', detail: '11 of 14 tasks', progress: 79, tone: 'lilac' },
  ];
  ngOnInit(): void {
    this.loadTasks();
  }

  private loadTasks(token?: string): void {
    this.taskApi.getTasks(this.pageSize, token).subscribe({
      next: (response) => {
        const tasks = this.extractTaskModels(response).filter((task) =>
          this.isOwnedByCurrentUser(task),
        );
        this.nextToken.set(this.extractNextToken(response));
        this.tasks.set(tasks.map((task, index) => this.toDashboardTask(task, index)));
      },
      error: (error: unknown) => console.error('Unable to load tasks', error),
    });
  }

  protected nextPage(): void {
    const token = this.nextToken();
    if (!token) {
      return;
    }

    this.pageTokens.update((tokens) => [...tokens, token]);
    this.currentPage.update((page) => page + 1);
    this.loadTasks(token);
  }

  protected previousPage(): void {
    if (this.currentPage() <= 1) {
      return;
    }

    const tokens = this.pageTokens().slice(0, -1);
    const token = tokens[tokens.length - 1];
    this.pageTokens.set(tokens);
    this.currentPage.update((page) => page - 1);
    this.loadTasks(token);
  }

  protected displayResourceValue(value: unknown): string {
    if (value === null || value === undefined || value === '') {
      return 'Not provided';
    }

    if (typeof value === 'object') {
      try {
        return JSON.stringify(value);
      } catch {
        return String(value);
      }
    }

    return String(value);
  }

  protected reloadFirstPage(): void {
    this.pageTokens.set([undefined]);
    this.currentPage.set(1);
    this.loadTasks();
  }

  protected setFilter(filter: TaskFilter): void {
    this.taskFilter.set(filter);
  }

  protected toggleTask(id: string): void {
    const task = this.tasks().find((item) => item.id === id);
    if (!task) {
      return;
    }

    const completed = !task.completed;
    this.taskApi.updateTask(id, { status: completed ? 'completed' : 'open' }).subscribe({
      error: (error: unknown) => console.error('Unable to update task', error),
    });
    this.tasks.update((tasks) =>
      tasks.map((task) =>
        task.id === id
          ? {
              ...task,
              completed,
              status: completed ? 'done' : 'open',
            }
          : task,
      ),
    );
  }

  protected openEditTaskDialog(id: string): void {
    const task = this.tasks().find((item) => item.id === id);
    if (!task) {
      return;
    }

    this.dialog
      .open(AddTaskDialogComponent, {
        width: '480px',
        disableClose: true,
        data: {
          title: task.title,
          description: task.description ?? '',
          status: task.status ?? (task.completed ? 'done' : 'open'),
        },
      })
      .afterClosed()
      .subscribe((result: AddTaskDialogResult | undefined) => {
        if (!result) {
          return;
        }

        this.taskApi
          .updateTask(id, {
            title: result.title,
            description: result.description,
            status: result.status,
          })
          .subscribe({
            next: () => {
              this.tasks.update((tasks) =>
                tasks.map((item) =>
                  item.id === id
                    ? {
                        ...item,
                        title: result.title,
                        description: result.description,
                        status: result.status,
                        completed: result.status === 'done',
                      }
                    : item,
                ),
              );
            },
            error: (error: unknown) => console.error('Unable to update task', error),
          });
      });
  }

  protected deleteTask(id: string): void {
    if (!window.confirm('Delete this task?')) {
      return;
    }

    this.taskApi.deleteTask(id).subscribe({
      next: () => {
        this.loadTasks(this.pageTokens().at(-1));
      },
      error: (error: unknown) => console.error('Unable to delete task', error),
    });
  }

  protected openAddTaskDialog(): void {
    this.dialog
      .open(AddTaskDialogComponent, {
        width: '480px',
        disableClose: true,
      })
      .afterClosed()
      .subscribe((result: AddTaskDialogResult | undefined) => {
        if (!result) {
          return;
        }

        this.taskApi
          .createTask({
            title: result.title,
            description: result.description,
            status: result.status,
          })
          .subscribe({
          next: (response) => {
            const created = this.extractTaskModels(response)[0];
            const task = created
              ? this.toDashboardTask(
                  {
                    ...created,
                    title: created.title ?? result.title,
                    description: created.description ?? result.description,
                    status: created.status ?? result.status,
                  },
                  this.tasks().length,
                )
              : {
                  id: `task-${Date.now()}`,
                  resource: {
                    title: result.title,
                    description: result.description,
                    status: result.status,
                    project: 'Personal',
                    due: 'Today',
                    priority: 'Medium',
                  },
                  title: result.title,
                  project: 'Personal',
                  due: 'Today',
                  priority: 'Medium' as const,
                  completed: result.status === 'done',
                  overdue: false,
                  initials: 'AM',
                  avatarTone: 'blue' as const,
                  createdBy: 'API',
                  updatedBy: 'API',
                };
            this.tasks.update((tasks) => [task, ...tasks]);
          },
            error: (error: unknown) => console.error('Unable to create task', error),
          });
      });
  }

  private extractTaskModels(response: unknown): TaskApiModel[] {
    const payload = this.extractResponseData(response);
    if (Array.isArray(payload)) {
      return payload as TaskApiModel[];
    }
    if (typeof payload === 'object' && payload !== null) {
      const record = payload as Record<string, unknown>;
      const collection = record['tasks'] ?? record['Items'] ?? record['items'];
      if (Array.isArray(collection)) {
        return collection as TaskApiModel[];
      }
      if (typeof record['id'] === 'string' || typeof record['taskId'] === 'string') {
        return [record as TaskApiModel];
      }
    }
    return [];
  }

  private isOwnedByCurrentUser(task: TaskApiModel): boolean {
    const user = this.authService.user();
    if (!user) {
      return false;
    }

    const expected = [user.id, user.email, user.fullName]
      .filter((value): value is string => typeof value === 'string')
      .map((value) => value.trim().toLowerCase())
      .filter(Boolean);
    const ownerValues = [
      task.createdBy,
      task.createdByName,
      task.createdByUser,
      task.creator,
      task['createdById'],
      task['createdByEmail'],
      task['ownerId'],
      task['owner'],
      task['userId'],
    ];

    return ownerValues.some((value) =>
      this.collectStrings(value).some((item) => expected.includes(item.toLowerCase())),
    );
  }

  private collectStrings(value: unknown): string[] {
    if (typeof value === 'string') {
      return [value.trim()].filter(Boolean);
    }
    if (Array.isArray(value)) {
      return value.flatMap((item) => this.collectStrings(item));
    }
    if (typeof value === 'object' && value !== null) {
      return Object.values(value).flatMap((item) => this.collectStrings(item));
    }
    return [];
  }

  private extractNextToken(response: unknown): string | undefined {
    const payload = this.extractResponseData(response);
    if (typeof payload !== 'object' || payload === null) {
      return undefined;
    }

    const record = payload as Record<string, unknown>;
    return typeof record['nextToken'] === 'string' ? record['nextToken'] : undefined;
  }

  private extractResponseData(response: unknown): unknown {
    if (typeof response !== 'object' || response === null) {
      return response;
    }

    const record = response as Record<string, unknown>;
    return 'data' in record ? record['data'] : response;
  }

  private toDashboardTask(task: TaskApiModel, index: number): DashboardTask {
    const title =
      typeof task.title === 'string'
        ? task.title
        : typeof task.name === 'string'
          ? task.name
          : 'Untitled task';
    const priority =
      task.priority === 'High' || task.priority === 'Low' ? task.priority : 'Medium';
    const status =
      task.status === 'in-progress' || task.status === 'done' || task.status === 'open'
        ? task.status
        : task.status === 'completed'
          ? 'done'
          : undefined;
    return {
      id: task.id ?? task.taskId ?? `task-${index}`,
      resource: task,
      title,
      description: typeof task.description === 'string' ? task.description : undefined,
      status,
      project: typeof task.project === 'string' ? task.project : 'Personal',
      due: typeof task.due === 'string' ? task.due : 'Today',
      priority,
      completed: task.completed === true || task.status === 'completed' || task.status === 'done',
      overdue: task.overdue === true,
      initials: 'AM',
      avatarTone: 'blue',
      createdBy: this.extractUserName(
        task.createdByName,
        task.createdBy,
        task.createdByUser,
        task.creator,
      ),
      updatedBy: this.extractUserName(
        task.updatedByName,
        task.updatedBy,
        task.updatedByUser,
        task.updater,
      ),
    };
  }

  private extractUserName(...values: unknown[]): string {
    for (const value of values) {
      if (typeof value === 'string' && value.trim()) {
        return value.trim();
      }

      if (typeof value === 'object' && value !== null) {
        const record = value as Record<string, unknown>;
        const name =
          record['fullName'] ??
          record['name'] ??
          record['displayName'] ??
          record['username'] ??
          record['email'];
        if (typeof name === 'string' && name.trim()) {
          return name.trim();
        }
      }
    }

    return 'Not provided';
  }
}
