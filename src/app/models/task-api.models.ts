export interface TaskApiModel {
  id?: string;
  taskId?: string;
  title?: string;
  name?: string;
  description?: string;
  status?: string;
  createdAt?: string;
  project?: string;
  due?: string;
  priority?: string;
  completed?: boolean;
  overdue?: boolean;
  createdBy?: unknown;
  updatedBy?: unknown;
  createdByName?: unknown;
  updatedByName?: unknown;
  createdByUser?: unknown;
  updatedByUser?: unknown;
  creator?: unknown;
  updater?: unknown;
  [key: string]: unknown;
}
