import { getDb } from '../indexeddb-base';
import type { TaskAttachmentPort } from '../../modules/attachments/port';
import type { TaskAttachment } from '../../modules/attachments/types';
import type { CreateAttachmentInput } from '../../modules/attachments/dto';
import type { ApiResponse } from '../../modules/common/types';

export class IndexedDbAttachmentAdapter implements TaskAttachmentPort {
  async findByTaskId(taskId: string): Promise<ApiResponse<TaskAttachment[]>> {
    try {
      const db = await getDb();
      const all: TaskAttachment[] = await db.getAll('attachments');
      const filtered = all.filter((attachmentItem) => attachmentItem.taskId === taskId && attachmentItem.deletedAt === null);

      // Populate local blobUrl if blob is present in files store
      for (const attachment of filtered) {
        if (!attachment.blobUrl && attachment.filePath) {
          const fileRecord = await db.get('files', attachment.filePath);
          if (fileRecord && fileRecord.blob) {
            attachment.blobUrl = URL.createObjectURL(fileRecord.blob);
          }
        }
      }

      return { success: true, data: filtered };
    } catch (error) {
      console.error('IndexedDbAttachmentAdapter.findByTaskId error:', error);
      return { success: false, data: [], error: 'Gagal memuat lampiran' };
    }
  }

  async findById(id: string): Promise<ApiResponse<TaskAttachment | null>> {
    try {
      const db = await getDb();
      const attachment: TaskAttachment | undefined = await db.get('attachments', id);
      if (!attachment || attachment.deletedAt !== null) {
        return { success: true, data: null };
      }
      return { success: true, data: attachment };
    } catch (error) {
      console.error('IndexedDbAttachmentAdapter.findById error:', error);
      return { success: false, data: null, error: 'Gagal memuat lampiran' };
    }
  }

  async create(dto: CreateAttachmentInput, actorId: string): Promise<ApiResponse<TaskAttachment>> {
    try {
      const db = await getDb();
      const now = new Date().toISOString();
      const fileId = 'file_' + Math.random().toString(36).substring(2, 9);

      let blobUrl = '';
      if (dto.fileBlob) {
        await db.put('files', {
          id: fileId,
          name: dto.fileName,
          size: dto.fileSize,
          type: dto.fileType,
          blob: dto.fileBlob,
          createdAt: now
        });
        blobUrl = URL.createObjectURL(dto.fileBlob);
      }

      const newAttachment: TaskAttachment = {
        id: 'att_' + Math.random().toString(36).substring(2, 9),
        taskId: dto.taskId,
        fileName: dto.fileName,
        fileSize: dto.fileSize,
        fileType: dto.fileType,
        filePath: fileId,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
        createdBy: actorId,
        updatedBy: actorId,
        deletedBy: null,
        blobUrl: blobUrl || undefined
      };

      await db.put('attachments', newAttachment);
      return { success: true, data: newAttachment, message: 'Lampiran berhasil diunggah' };
    } catch (error) {
      console.error('IndexedDbAttachmentAdapter.create error:', error);
      return { success: false, data: null as unknown as TaskAttachment, error: 'Gagal menyimpan lampiran' };
    }
  }

  async softDelete(id: string, actorId: string): Promise<ApiResponse<boolean>> {
    try {
      const db = await getDb();
      const attachment: TaskAttachment | undefined = await db.get('attachments', id);
      if (!attachment) return { success: false, data: false, error: 'Lampiran tidak ditemukan' };

      const now = new Date().toISOString();
      attachment.deletedAt = now;
      attachment.deletedBy = actorId;
      attachment.updatedAt = now;

      await db.put('attachments', attachment);
      return { success: true, data: true, message: 'Lampiran berhasil dihapus' };
    } catch (error) {
      console.error('IndexedDbAttachmentAdapter.softDelete error:', error);
      return { success: false, data: false, error: 'Gagal menghapus lampiran' };
    }
  }
}
