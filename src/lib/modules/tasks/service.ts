import type { TaskRepository } from './repository';
import type { Task, TaskQuadrant } from './types';
import type { CreateTaskDto, UpdateTaskDto, TaskFilterDto } from './dto';
import type { ApiResponse, PaginatedResult } from '../common/types';
import { createTaskSchema, updateTaskSchema, moveQuadrantSchema } from './validator';

/**
 * TaskService: Pure business logic layer with Zod validation
 * Zero new instantiation
 */
export class TaskService {
  constructor(private readonly repository: TaskRepository) {}

  async findMany(filter?: TaskFilterDto): Promise<ApiResponse<PaginatedResult<Task>>> {
    return this.repository.findMany(filter);
  }

  async findById(id: string): Promise<ApiResponse<Task | null>> {
    if (!id || id.trim() === '') {
      return { success: false, data: null, error: 'ID tugas tidak valid' };
    }
    return this.repository.findById(id);
  }

  async create(dto: CreateTaskDto, actorId: string): Promise<ApiResponse<Task>> {
    const validation = createTaskSchema.safeParse(dto);
    if (!validation.success) {
      const errorMsg = validation.error.issues.map((issue) => issue.message).join(', ');
      return { success: false, data: null as unknown as Task, error: errorMsg };
    }

    return this.repository.create(validation.data, actorId);
  }

  async update(id: string, dto: UpdateTaskDto, actorId: string): Promise<ApiResponse<Task>> {
    if (!id || id.trim() === '') {
      return { success: false, data: null as unknown as Task, error: 'ID tugas tidak valid' };
    }

    const validation = updateTaskSchema.safeParse(dto);
    if (!validation.success) {
      const errorMsg = validation.error.issues.map((issue) => issue.message).join(', ');
      return { success: false, data: null as unknown as Task, error: errorMsg };
    }

    return this.repository.update(id, validation.data, actorId);
  }

  async softDelete(id: string, actorId: string): Promise<ApiResponse<boolean>> {
    if (!id || id.trim() === '') {
      return { success: false, data: false, error: 'ID tugas tidak valid' };
    }
    return this.repository.softDelete(id, actorId);
  }

  async moveQuadrant(id: string, quadrant: TaskQuadrant, actorId: string): Promise<ApiResponse<Task>> {
    if (!id || id.trim() === '') {
      return { success: false, data: null as unknown as Task, error: 'ID tugas tidak valid' };
    }

    const validation = moveQuadrantSchema.safeParse({ quadrant });
    if (!validation.success) {
      return { success: false, data: null as unknown as Task, error: 'Kuadran tidak valid' };
    }

    return this.repository.moveQuadrant(id, quadrant, actorId);
  }

  async toggleComplete(id: string, actorId: string): Promise<ApiResponse<Task>> {
    if (!id || id.trim() === '') {
      return { success: false, data: null as unknown as Task, error: 'ID tugas tidak valid' };
    }
    return this.repository.toggleComplete(id, actorId);
  }

  async restore(id: string, actorId: string): Promise<ApiResponse<Task>> {
    if (!id || id.trim() === '') {
      return { success: false, data: null as unknown as Task, error: 'ID tugas tidak valid' };
    }
    return this.repository.restore(id, actorId);
  }
}
