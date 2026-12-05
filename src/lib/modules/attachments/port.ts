import type { ApiResponse } from '../common/types';
import type { TaskAttachment } from './types';
import type { CreateAttachmentInput, AttachmentFilterDto } from './dto';

export interface TaskAttachmentPort {
  findByTaskId(taskId: string): Promise<ApiResponse<TaskAttachment[]>>;
  findById(id: string): Promise<ApiResponse<TaskAttachment | null>>;
  create(dto: CreateAttachmentInput, actorId: string): Promise<ApiResponse<TaskAttachment>>;
  softDelete(id: string, actorId: string): Promise<ApiResponse<boolean>>;
}
