import type { TaskQuadrant, TaskStatus } from './types';

export interface CreateTaskDto {
  title: string;
  description?: string | null;
  quadrant?: TaskQuadrant;
  dueDate?: Date | string | null;
}

export interface UpdateTaskDto {
  title?: string;
  description?: string | null;
  quadrant?: TaskQuadrant;
  status?: TaskStatus;
  dueDate?: Date | string | null;
  completedAt?: Date | string | null;
  sortOrder?: number;
}

export interface TaskFilterDto {
  userId?: string;
  search?: string;
  quadrant?: TaskQuadrant | 'ALL';
  status?: TaskStatus | 'ALL' | 'ACTIVE';
  dueDateFilter?: 'ALL' | 'OVERDUE' | 'TODAY' | 'THIS_WEEK' | 'UPCOMING' | 'NO_DATE';
  page?: number;
  limit?: number;
  sortBy?: 'dueDate' | 'createdAt' | 'sortOrder';
  sortDir?: 'asc' | 'desc';
  includeDeleted?: boolean;
}

export interface MoveQuadrantDto {
  quadrant: TaskQuadrant;
}
