import type { TaskPort } from './port';
import type { Task, TaskQuadrant } from './types';
import type { CreateTaskDto, UpdateTaskDto, TaskFilterDto } from './dto';
import type { ApiResponse, PaginatedResult } from '../common/types';

/**
 * TaskRepository: Pure class delegating to TaskPort
 * Sesuai Aturan Arsitektur: DILARANG mengimplementasikan Port dan zero new!
 */
export class TaskRepository {
  constructor(private readonly adapter: TaskPort) {}

  async findMany(filter?: TaskFilterDto): Promise<ApiResponse<PaginatedResult<Task>>> {
    return this.adapter.findMany(filter);
  }

  async findById(id: string): Promise<ApiResponse<Task | null>> {
    return this.adapter.findById(id);
  }

  async create(dto: CreateTaskDto, actorId: string): Promise<ApiResponse<Task>> {
    return this.adapter.create(dto, actorId);
  }

  async update(id: string, dto: UpdateTaskDto, actorId: string): Promise<ApiResponse<Task>> {
    return this.adapter.update(id, dto, actorId);
  }

  async softDelete(id: string, actorId: string): Promise<ApiResponse<boolean>> {
    return this.adapter.softDelete(id, actorId);
  }

  async moveQuadrant(id: string, quadrant: TaskQuadrant, actorId: string): Promise<ApiResponse<Task>> {
    return this.adapter.moveQuadrant(id, quadrant, actorId);
  }

  async toggleComplete(id: string, actorId: string): Promise<ApiResponse<Task>> {
    return this.adapter.toggleComplete(id, actorId);
  }

  async restore(id: string, actorId: string): Promise<ApiResponse<Task>> {
    return this.adapter.restore(id, actorId);
  }
}
