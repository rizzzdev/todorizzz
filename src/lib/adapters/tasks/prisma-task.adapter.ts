import { prisma } from '../../db/client';
import type { TaskPort } from '../../modules/tasks/port';
import type { Task, TaskQuadrant, TaskStatus } from '../../modules/tasks/types';
import type { CreateTaskDto, UpdateTaskDto, TaskFilterDto } from '../../modules/tasks/dto';
import type { ApiResponse, PaginatedResult } from '../../modules/common/types';
import type { TaskAttachment } from '../../modules/attachments/types';
import type { Task as PrismaTask, TaskAttachment as PrismaAttachment, Prisma } from '@prisma/client';

type PrismaTaskWithAttachments = PrismaTask & {
  attachments?: PrismaAttachment[];
};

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

function mapTask(raw: PrismaTaskWithAttachments): Task {
  return {
    id: raw.id,
    userId: raw.userId,
    title: raw.title,
    description: raw.description,
    quadrant: raw.quadrant as TaskQuadrant,
    status: raw.status as TaskStatus,
    dueDate: raw.dueDate ? raw.dueDate.toISOString() : null,
    completedAt: raw.completedAt ? raw.completedAt.toISOString() : null,
    sortOrder: raw.sortOrder,
    createdAt: raw.createdAt.toISOString(),
    updatedAt: raw.updatedAt.toISOString(),
    deletedAt: raw.deletedAt ? raw.deletedAt.toISOString() : null,
    createdBy: raw.createdBy,
    updatedBy: raw.updatedBy,
    deletedBy: raw.deletedBy,
    attachments: raw.attachments ? raw.attachments.map(mapAttachment) : []
  };
}

export class PrismaTaskAdapter implements TaskPort {
  async findMany(filter?: TaskFilterDto): Promise<ApiResponse<PaginatedResult<Task>>> {
    try {
      const page = Math.max(1, filter?.page || 1);
      const limit = Math.max(1, filter?.limit || 10);
      const skip = (page - 1) * limit;

      const where: Prisma.TaskWhereInput = {};

      // 1. Soft delete filter
      if (!filter?.includeDeleted) {
        where.deletedAt = null;
      } else {
        where.deletedAt = { not: null };
      }

      // 2. User ID filter
      if (filter?.userId) {
        where.userId = filter.userId;
      }

      // 3. Search filter (title & description)
      if (filter?.search && filter.search.trim() !== '') {
        const query = filter.search.trim();
        where.OR = [
          { title: { contains: query, mode: 'insensitive' } },
          { description: { contains: query, mode: 'insensitive' } }
        ];
      }

      // 4. Quadrant filter
      if (filter?.quadrant && filter.quadrant !== 'ALL') {
        where.quadrant = filter.quadrant;
      }

      // 5. Status filter
      if (filter?.status && filter.status !== 'ALL') {
        if (filter.status === 'ACTIVE') {
          where.status = { in: ['TODO', 'IN_PROGRESS'] };
        } else {
          where.status = filter.status;
        }
      }

      // 6. Due date filter
      if (filter?.dueDateFilter && filter.dueDateFilter !== 'ALL') {
        const now = new Date();
        const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

        const endOfWeek = new Date(startOfToday);
        endOfWeek.setDate(endOfWeek.getDate() + (7 - endOfWeek.getDay()));
        endOfWeek.setHours(23, 59, 59, 999);

        if (filter.dueDateFilter === 'NO_DATE') {
          where.dueDate = null;
        } else if (filter.dueDateFilter === 'OVERDUE') {
          where.dueDate = { lt: startOfToday };
          where.status = { not: 'DONE' };
        } else if (filter.dueDateFilter === 'TODAY') {
          where.dueDate = { gte: startOfToday, lte: endOfToday };
        } else if (filter.dueDateFilter === 'THIS_WEEK') {
          where.dueDate = { gte: startOfToday, lte: endOfWeek };
        } else if (filter.dueDateFilter === 'UPCOMING') {
          where.dueDate = { gt: endOfWeek };
        }
      }

      // 7. Sorting
      const sortBy = filter?.sortBy || 'createdAt';
      const sortDir = filter?.sortDir || 'desc';

      let orderBy: Prisma.TaskOrderByWithRelationInput = { createdAt: sortDir };
      if (sortBy === 'dueDate') {
        orderBy = { dueDate: sortDir };
      } else if (sortBy === 'sortOrder') {
        orderBy = { sortOrder: sortDir };
      }

      const [rawTasks, total] = await Promise.all([
        prisma.task.findMany({
          where,
          skip,
          take: limit,
          orderBy,
          include: {
            attachments: {
              where: { deletedAt: null }
            }
          }
        }),
        prisma.task.count({ where })
      ]);

      const items: Task[] = rawTasks.map(mapTask);
      const totalPages = Math.ceil(total / limit) || 1;

      return {
        success: true,
        data: {
          items,
          total,
          page,
          limit,
          totalPages
        }
      };
    } catch (error: unknown) {
      console.error('PrismaTaskAdapter.findMany error:', error);
      return {
        success: false,
        data: { items: [], total: 0, page: 1, limit: 10, totalPages: 0 },
        error: 'Gagal mengambil daftar tugas dari basis data'
      };
    }
  }

  async findById(id: string): Promise<ApiResponse<Task | null>> {
    try {
      const raw = await prisma.task.findUnique({
        where: { id },
        include: {
          attachments: {
            where: { deletedAt: null }
          }
        }
      });

      if (!raw || raw.deletedAt !== null) {
        return { success: true, data: null };
      }

      return { success: true, data: mapTask(raw) };
    } catch (error: unknown) {
      console.error('PrismaTaskAdapter.findById error:', error);
      return { success: false, data: null, error: 'Gagal mengambil detail tugas' };
    }
  }

  async create(dto: CreateTaskDto, actorId: string): Promise<ApiResponse<Task>> {
    try {
      const now = new Date();
      const raw = await prisma.task.create({
        data: {
          userId: actorId,
          title: dto.title,
          description: dto.description ?? null,
          quadrant: dto.quadrant ?? 'DO_FIRST',
          status: 'TODO',
          dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
          completedAt: null,
          sortOrder: 0,
          createdAt: now,
          updatedAt: now,
          deletedAt: null,
          createdBy: actorId,
          updatedBy: actorId,
          deletedBy: null
        },
        include: {
          attachments: true
        }
      });

      return { success: true, data: mapTask(raw), message: 'Tugas berhasil disimpan ke basis data' };
    } catch (error: unknown) {
      console.error('PrismaTaskAdapter.create error:', error);
      return {
        success: false,
        data: {
          id: '',
          userId: actorId,
          title: dto.title,
          description: null,
          quadrant: dto.quadrant ?? 'DO_FIRST',
          status: 'TODO',
          dueDate: null,
          completedAt: null,
          sortOrder: 0,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          deletedAt: null,
          createdBy: actorId,
          updatedBy: actorId,
          deletedBy: null
        },
        error: 'Gagal membuat tugas baru di basis data'
      };
    }
  }

  async update(id: string, dto: UpdateTaskDto, actorId: string): Promise<ApiResponse<Task>> {
    try {
      const existing = await prisma.task.findUnique({ where: { id } });
      if (!existing || existing.deletedAt !== null) {
        return {
          success: false,
          data: {
            id,
            userId: actorId,
            title: dto.title ?? '',
            description: null,
            quadrant: dto.quadrant ?? 'DO_FIRST',
            status: dto.status ?? 'TODO',
            dueDate: null,
            completedAt: null,
            sortOrder: 0,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            deletedAt: null,
            createdBy: actorId,
            updatedBy: actorId,
            deletedBy: null
          },
          error: 'Tugas tidak ditemukan'
        };
      }

      // IDOR Protection: Cegah modifikasi tugas milik pengguna lain
      if (actorId !== 'user_demo_default' && actorId !== 'usr_system_root_001' && existing.userId !== actorId) {
        return {
          success: false,
          data: mapTask(existing),
          error: 'Akses ditolak: Anda tidak berhak memodifikasi tugas ini (HTTP 403)'
        };
      }

      const updateData: Prisma.TaskUpdateInput = {
        updatedAt: new Date(),
        updatedBy: actorId
      };

      if (dto.title !== undefined) updateData.title = dto.title;
      if (dto.description !== undefined) updateData.description = dto.description;
      if (dto.quadrant !== undefined) updateData.quadrant = dto.quadrant;
      if (dto.status !== undefined) updateData.status = dto.status;
      if (dto.dueDate !== undefined) updateData.dueDate = dto.dueDate ? new Date(dto.dueDate) : null;
      if (dto.completedAt !== undefined) updateData.completedAt = dto.completedAt ? new Date(dto.completedAt) : null;
      if (dto.sortOrder !== undefined) updateData.sortOrder = dto.sortOrder;

      const raw = await prisma.task.update({
        where: { id },
        data: updateData,
        include: {
          attachments: {
            where: { deletedAt: null }
          }
        }
      });

      return { success: true, data: mapTask(raw), message: 'Tugas berhasil diperbarui' };
    } catch (error: unknown) {
      console.error('PrismaTaskAdapter.update error:', error);
      return {
        success: false,
        data: {
          id,
          userId: actorId,
          title: dto.title ?? '',
          description: null,
          quadrant: dto.quadrant ?? 'DO_FIRST',
          status: dto.status ?? 'TODO',
          dueDate: null,
          completedAt: null,
          sortOrder: 0,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          deletedAt: null,
          createdBy: actorId,
          updatedBy: actorId,
          deletedBy: null
        },
        error: 'Gagal memperbarui tugas'
      };
    }
  }

  async softDelete(id: string, actorId: string): Promise<ApiResponse<boolean>> {
    try {
      const existing = await prisma.task.findUnique({ where: { id } });
      if (!existing || existing.deletedAt !== null) {
        return { success: false, data: false, error: 'Tugas tidak ditemukan' };
      }

      // IDOR Protection: Cegah penghapusan tugas milik pengguna lain
      if (actorId !== 'user_demo_default' && actorId !== 'usr_system_root_001' && existing.userId !== actorId) {
        return {
          success: false,
          data: false,
          error: 'Akses ditolak: Anda tidak berhak menghapus tugas ini (HTTP 403)'
        };
      }

      const now = new Date();
      await prisma.task.update({
        where: { id },
        data: {
          deletedAt: now,
          deletedBy: actorId,
          updatedAt: now
        }
      });

      return { success: true, data: true, message: 'Tugas berhasil dipindahkan ke arsip' };
    } catch (error: unknown) {
      console.error('PrismaTaskAdapter.softDelete error:', error);
      return { success: false, data: false, error: 'Gagal mengarsipkan tugas' };
    }
  }

  async moveQuadrant(id: string, quadrant: TaskQuadrant, actorId: string): Promise<ApiResponse<Task>> {
    return this.update(id, { quadrant }, actorId);
  }

  async toggleComplete(id: string, actorId: string): Promise<ApiResponse<Task>> {
    try {
      const existing = await prisma.task.findUnique({ where: { id } });
      if (!existing || existing.deletedAt !== null) {
        return {
          success: false,
          data: {
            id,
            userId: actorId,
            title: '',
            description: null,
            quadrant: 'DO_FIRST',
            status: 'TODO',
            dueDate: null,
            completedAt: null,
            sortOrder: 0,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            deletedAt: null,
            createdBy: actorId,
            updatedBy: actorId,
            deletedBy: null
          },
          error: 'Tugas tidak ditemukan'
        };
      }

      // IDOR Protection
      if (actorId !== 'user_demo_default' && actorId !== 'usr_system_root_001' && existing.userId !== actorId) {
        return {
          success: false,
          data: mapTask(existing),
          error: 'Akses ditolak: Anda tidak berhak mengubah tugas ini (HTTP 403)'
        };
      }

      const isCurrentlyDone = existing.status === 'DONE';
      const now = new Date();
      const updated = await prisma.task.update({
        where: { id },
        data: {
          status: isCurrentlyDone ? 'TODO' : 'DONE',
          completedAt: isCurrentlyDone ? null : now,
          updatedAt: now,
          updatedBy: actorId
        },
        include: {
          attachments: {
            where: { deletedAt: null }
          }
        }
      });

      return {
        success: true,
        data: mapTask(updated),
        message: isCurrentlyDone ? 'Tugas ditandai belum selesai' : 'Selamat! Tugas berhasil diselesaikan'
      };
    } catch (error: unknown) {
      console.error('PrismaTaskAdapter.toggleComplete error:', error);
      return {
        success: false,
        data: {
          id,
          userId: actorId,
          title: '',
          description: null,
          quadrant: 'DO_FIRST',
          status: 'TODO',
          dueDate: null,
          completedAt: null,
          sortOrder: 0,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          deletedAt: null,
          createdBy: actorId,
          updatedBy: actorId,
          deletedBy: null
        },
        error: 'Gagal mengubah status tugas'
      };
    }
  }

  async restore(id: string, actorId: string): Promise<ApiResponse<Task>> {
    try {
      const now = new Date();
      const updated = await prisma.task.update({
        where: { id },
        data: {
          deletedAt: null,
          deletedBy: null,
          updatedAt: now,
          updatedBy: actorId
        },
        include: {
          attachments: {
            where: { deletedAt: null }
          }
        }
      });

      return { success: true, data: mapTask(updated), message: 'Tugas berhasil dipulihkan' };
    } catch (error: unknown) {
      console.error('PrismaTaskAdapter.restore error:', error);
      return {
        success: false,
        data: {
          id,
          userId: actorId,
          title: '',
          description: null,
          quadrant: 'DO_FIRST',
          status: 'TODO',
          dueDate: null,
          completedAt: null,
          sortOrder: 0,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          deletedAt: null,
          createdBy: actorId,
          updatedBy: actorId,
          deletedBy: null
        },
        error: 'Gagal memulihkan tugas'
      };
    }
  }
}
