import { prisma } from '../../db/client';
import type { TaskAttachmentPort } from '../../modules/attachments/port';
import type { TaskAttachment } from '../../modules/attachments/types';
import type { CreateAttachmentInput } from '../../modules/attachments/dto';
import type { ApiResponse } from '../../modules/common/types';
import type { TaskAttachment as PrismaAttachment } from '@prisma/client';

function mapAttachment(raw: PrismaAttachment): TaskAttachment {
  return {
    id: raw.id,
    taskId: raw.taskId,
    fileName: raw.fileName,
    fileSize: raw.fileSize,
    fileType: raw.fileType,
    filePath: raw.filePath,
    createdAt: raw.createdAt.toISOString(),
    updatedAt: raw.updatedAt.toISOString(),
    deletedAt: raw.deletedAt ? raw.deletedAt.toISOString() : null,
    createdBy: raw.createdBy,
    updatedBy: raw.updatedBy,
    deletedBy: raw.deletedBy
  };
}

export class PrismaAttachmentAdapter implements TaskAttachmentPort {
  async findByTaskId(taskId: string): Promise<ApiResponse<TaskAttachment[]>> {
    try {
      const records = await prisma.taskAttachment.findMany({
        where: {
          taskId,
          deletedAt: null
        },
        orderBy: { createdAt: 'desc' }
      });

      return {
        success: true,
        data: records.map(mapAttachment)
      };
    } catch (error: unknown) {
      console.error('PrismaAttachmentAdapter.findByTaskId error:', error);
      return { success: false, data: [], error: 'Gagal memuat lampiran tugas' };
    }
  }

  async findById(id: string): Promise<ApiResponse<TaskAttachment | null>> {
    try {
      const record = await prisma.taskAttachment.findUnique({
        where: { id }
      });

      if (!record || record.deletedAt !== null) {
        return { success: true, data: null };
      }

      return { success: true, data: mapAttachment(record) };
    } catch (error: unknown) {
      console.error('PrismaAttachmentAdapter.findById error:', error);
      return { success: false, data: null, error: 'Gagal mencari lampiran' };
    }
  }

  async create(dto: CreateAttachmentInput, actorId: string): Promise<ApiResponse<TaskAttachment>> {
    try {
      const now = new Date();
      const filePath = `uploads/${dto.taskId}_${Date.now()}_${dto.fileName.replace(/[^a-zA-Z0-9.-]/g, '_')}`;

      const created = await prisma.taskAttachment.create({
        data: {
          taskId: dto.taskId,
          fileName: dto.fileName,
          fileSize: dto.fileSize,
          fileType: dto.fileType,
          filePath,
          createdAt: now,
          updatedAt: now,
          deletedAt: null,
          createdBy: actorId,
          updatedBy: actorId,
          deletedBy: null
        }
      });

      return {
        success: true,
        data: mapAttachment(created),
        message: 'Lampiran berhasil disimpan'
      };
    } catch (error: unknown) {
      console.error('PrismaAttachmentAdapter.create error:', error);
      return {
        success: false,
        data: {
          id: '',
          taskId: dto.taskId,
          fileName: dto.fileName,
          fileSize: dto.fileSize,
          fileType: dto.fileType,
          filePath: '',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          deletedAt: null,
          createdBy: actorId,
          updatedBy: actorId,
          deletedBy: null
        },
        error: 'Gagal menyimpan lampiran tugas ke basis data'
      };
    }
  }

  async softDelete(id: string, actorId: string): Promise<ApiResponse<boolean>> {
    try {
      const now = new Date();
      await prisma.taskAttachment.update({
        where: { id },
        data: {
          deletedAt: now,
          deletedBy: actorId,
          updatedAt: now
        }
      });

      return { success: true, data: true, message: 'Lampiran berhasil dihapus' };
    } catch (error: unknown) {
      console.error('PrismaAttachmentAdapter.softDelete error:', error);
      return { success: false, data: false, error: 'Gagal menghapus lampiran' };
    }
  }
}
