import type { TaskAttachmentPort } from '../../modules/attachments/port';
import type { TaskAttachment } from '../../modules/attachments/types';
import type { CreateAttachmentInput } from '../../modules/attachments/dto';
import type { ApiResponse } from '../../modules/common/types';

export class HttpAttachmentAdapter implements TaskAttachmentPort {
  async findByTaskId(taskId: string): Promise<ApiResponse<TaskAttachment[]>> {
    const response = await fetch(`/api/attachments?taskId=${encodeURIComponent(taskId)}`);
    return response.json();
  }

  async findById(id: string): Promise<ApiResponse<TaskAttachment | null>> {
    const response = await fetch(`/api/attachments/${id}`);
    return response.json();
  }

  async create(dto: CreateAttachmentInput, actorId: string): Promise<ApiResponse<TaskAttachment>> {
    if (dto.fileBlob) {
      const formData = new FormData();
      formData.set('taskId', dto.taskId);
      formData.set('file', dto.fileBlob, dto.fileName);

      const response = await fetch('/api/attachments', {
        method: 'POST',
        body: formData
      });
      return response.json();
    } else {
      const response = await fetch('/api/attachments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dto)
      });
      return response.json();
    }
  }

  async softDelete(id: string, actorId: string): Promise<ApiResponse<boolean>> {
    const response = await fetch(`/api/attachments/${id}`, {
      method: 'DELETE'
    });
    return response.json();
  }
}
