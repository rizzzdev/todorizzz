import type { TaskAttachmentRepository } from './repository';
import type { TaskAttachment } from './types';
import type { CreateAttachmentInput } from './dto';
import type { ApiResponse } from '../common/types';
import { createAttachmentSchema } from './validator';

export class TaskAttachmentService {
  constructor(private readonly repository: TaskAttachmentRepository) {}

  async findByTaskId(taskId: string): Promise<ApiResponse<TaskAttachment[]>> {
    if (!taskId || taskId.trim() === '') {
      return { success: false, data: [], error: 'Task ID tidak valid' };
    }
    return this.repository.findByTaskId(taskId);
  }

  async findById(id: string): Promise<ApiResponse<TaskAttachment | null>> {
    if (!id || id.trim() === '') {
      return { success: false, data: null, error: 'ID lampiran tidak valid' };
    }
    return this.repository.findById(id);
  }

  async create(dto: CreateAttachmentInput, actorId: string): Promise<ApiResponse<TaskAttachment>> {
    const validation = createAttachmentSchema.safeParse(dto);
    if (!validation.success) {
      const errorMsg = validation.error.issues.map((issue) => issue.message).join(', ');
      return { success: false, data: null as unknown as TaskAttachment, error: errorMsg };
    }
    return this.repository.create(dto, actorId);
  }

  async softDelete(id: string, actorId: string): Promise<ApiResponse<boolean>> {
    if (!id || id.trim() === '') {
      return { success: false, data: false, error: 'ID lampiran tidak valid' };
    }
    return this.repository.softDelete(id, actorId);
  }
}
