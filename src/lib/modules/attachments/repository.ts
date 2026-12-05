import type { TaskAttachmentPort } from './port';
import type { TaskAttachment } from './types';
import type { CreateAttachmentInput } from './dto';
import type { ApiResponse } from '../common/types';

export class TaskAttachmentRepository {
  constructor(private readonly adapter: TaskAttachmentPort) {}

  async findByTaskId(taskId: string): Promise<ApiResponse<TaskAttachment[]>> {
    return this.adapter.findByTaskId(taskId);
  }

  async findById(id: string): Promise<ApiResponse<TaskAttachment | null>> {
    return this.adapter.findById(id);
  }

  async create(dto: CreateAttachmentInput, actorId: string): Promise<ApiResponse<TaskAttachment>> {
    return this.adapter.create(dto, actorId);
  }

  async softDelete(id: string, actorId: string): Promise<ApiResponse<boolean>> {
    return this.adapter.softDelete(id, actorId);
  }
}
