export type TaskPriority = 'High' | 'Medium' | 'Low';
export type TaskFilter = 'all' | 'today' | 'completed';

export interface DashboardTask {
  id: string;
  resource: import('./task-api.models').TaskApiModel;
  title: string;
  description?: string;
  status?: 'open' | 'in-progress' | 'done';
  project: string;
  due: string;
  priority: TaskPriority;
  completed: boolean;
  overdue: boolean;
  initials: string;
  avatarTone: 'blue' | 'peach' | 'lilac' | 'mint';
  createdBy: string;
  updatedBy: string;
}

export interface DashboardProject {
  name: string;
  detail: string;
  progress: number;
  tone: 'ocean' | 'aqua' | 'lilac';
}
