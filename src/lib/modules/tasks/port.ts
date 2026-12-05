import type { ApiResponse, PaginatedResult } from '../common/types';
import type { Task, TaskQuadrant } from './types';
import type { CreateTaskDto, UpdateTaskDto, TaskFilterDto } from './dto';

/**
 * TaskPort: Kontrak interface adapter untuk entitas Task
 */
export interface TaskPort {
  findMany(filter?: TaskFilterDto): Promise<ApiResponse<PaginatedResult<Task>>>;
  findById(id: string): Promise<ApiResponse<Task | null>>;
  create(dto: CreateTaskDto, actorId: string): Promise<ApiResponse<Task>>;
  update(id: string, dto: UpdateTaskDto, actorId: string): Promise<ApiResponse<Task>>;
  softDelete(id: string, actorId: string): Promise<ApiResponse<boolean>>;
  moveQuadrant(id: string, quadrant: TaskQuadrant, actorId: string): Promise<ApiResponse<Task>>;
  toggleComplete(id: string, actorId: string): Promise<ApiResponse<Task>>;
  restore(id: string, actorId: string): Promise<ApiResponse<Task>>;
}
