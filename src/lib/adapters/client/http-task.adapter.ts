import type { TaskPort } from '../../modules/tasks/port';
import type { Task, TaskQuadrant } from '../../modules/tasks/types';
import type { CreateTaskDto, UpdateTaskDto, TaskFilterDto } from '../../modules/tasks/dto';
import type { ApiResponse, PaginatedResult } from '../../modules/common/types';

export class HttpTaskAdapter implements TaskPort {
  async findMany(filter?: TaskFilterDto): Promise<ApiResponse<PaginatedResult<Task>>> {
    const params = new URLSearchParams();
    if (filter?.page) params.set('page', String(filter.page));
    if (filter?.limit) params.set('limit', String(filter.limit));
    if (filter?.search) params.set('search', filter.search);
    if (filter?.quadrant && filter.quadrant !== 'ALL') params.set('quadrant', filter.quadrant);
    if (filter?.status && filter.status !== 'ALL') params.set('status', filter.status);
    if (filter?.dueDateFilter && filter.dueDateFilter !== 'ALL') params.set('dueDateFilter', filter.dueDateFilter);
    if (filter?.sortBy) params.set('sortBy', filter.sortBy);
    if (filter?.sortDir) params.set('sortDir', filter.sortDir);
    if (filter?.includeDeleted) params.set('includeDeleted', 'true');

    const url = `/api/tasks${params.toString() ? '?' + params.toString() : ''}`;
    const response = await fetch(url);
    return response.json();
  }

  async findById(id: string): Promise<ApiResponse<Task | null>> {
    const response = await fetch(`/api/tasks/${id}`);
    return response.json();
  }

  async create(dto: CreateTaskDto, actorId: string): Promise<ApiResponse<Task>> {
    const response = await fetch('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dto)
    });
    return response.json();
  }

  async update(id: string, dto: UpdateTaskDto, actorId: string): Promise<ApiResponse<Task>> {
    const response = await fetch(`/api/tasks/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dto)
    });
    return response.json();
  }

  async softDelete(id: string, actorId: string): Promise<ApiResponse<boolean>> {
    const response = await fetch(`/api/tasks/${id}`, {
      method: 'DELETE'
    });
    return response.json();
  }

  async moveQuadrant(id: string, quadrant: TaskQuadrant, actorId: string): Promise<ApiResponse<Task>> {
    const response = await fetch('/api/tasks', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'moveQuadrant', taskId: id, quadrant })
    });
    return response.json();
  }

  async toggleComplete(id: string, actorId: string): Promise<ApiResponse<Task>> {
    const response = await fetch('/api/tasks', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'toggleComplete', taskId: id })
    });
    return response.json();
  }

  async restore(id: string, actorId: string): Promise<ApiResponse<Task>> {
    const response = await fetch('/api/tasks', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'restore', taskId: id })
    });
    return response.json();
  }
}
