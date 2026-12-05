import { getDb } from '../indexeddb-base';
import type { TaskPort } from '../../modules/tasks/port';
import type { Task, TaskQuadrant } from '../../modules/tasks/types';
import type { CreateTaskDto, UpdateTaskDto, TaskFilterDto } from '../../modules/tasks/dto';
import type { ApiResponse, PaginatedResult } from '../../modules/common/types';

export class IndexedDbTaskAdapter implements TaskPort {
  async findMany(filter?: TaskFilterDto): Promise<ApiResponse<PaginatedResult<Task>>> {
    try {
      const db = await getDb();
      let allTasks: Task[] = await db.getAll('tasks');

      // 1. Soft delete filter
      if (!filter?.includeDeleted) {
        allTasks = allTasks.filter((taskItem) => taskItem.deletedAt === null);
      } else {
        allTasks = allTasks.filter((taskItem) => taskItem.deletedAt !== null);
      }

      // 2. User ID filter
      if (filter?.userId) {
        allTasks = allTasks.filter((taskItem) => taskItem.userId === filter.userId);
      }

      // 3. Search filter (title & description)
      if (filter?.search && filter.search.trim() !== '') {
        const query = filter.search.toLowerCase();
        allTasks = allTasks.filter(
          (taskItem) =>
            taskItem.title.toLowerCase().includes(query) ||
            (taskItem.description && taskItem.description.toLowerCase().includes(query))
        );
      }

      // 4. Quadrant filter
      if (filter?.quadrant && filter.quadrant !== 'ALL') {
        allTasks = allTasks.filter((taskItem) => taskItem.quadrant === filter.quadrant);
      }

      // 5. Status filter
      if (filter?.status && filter.status !== 'ALL') {
        if (filter.status === 'ACTIVE') {
          allTasks = allTasks.filter((taskItem) => taskItem.status === 'TODO' || taskItem.status === 'IN_PROGRESS');
        } else {
          allTasks = allTasks.filter((taskItem) => taskItem.status === filter.status);
        }
      }

      // 6. Due date filter
      if (filter?.dueDateFilter && filter.dueDateFilter !== 'ALL') {
        const now = new Date();
        const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);

        const endOfWeek = new Date(startOfToday);
        endOfWeek.setDate(endOfWeek.getDate() + (7 - endOfWeek.getDay()));

        allTasks = allTasks.filter((taskItem) => {
          if (!taskItem.dueDate) return filter.dueDateFilter === 'NO_DATE';
          const due = new Date(taskItem.dueDate);
          if (filter.dueDateFilter === 'OVERDUE') return due < startOfToday && taskItem.status !== 'DONE';
          if (filter.dueDateFilter === 'TODAY') return due >= startOfToday && due <= endOfToday;
          if (filter.dueDateFilter === 'THIS_WEEK') return due >= startOfToday && due <= endOfWeek;
          if (filter.dueDateFilter === 'UPCOMING') return due > endOfWeek;
          return true;
        });
      }

      // 7. Sorting
      const sortBy = filter?.sortBy || 'createdAt';
      const sortDir = filter?.sortDir || 'desc';

      allTasks.sort((taskA, taskB) => {
        let valA: number | string = 0;
        let valB: number | string = 0;

        if (sortBy === 'dueDate') {
          valA = taskA.dueDate ? new Date(taskA.dueDate).getTime() : Infinity;
          valB = taskB.dueDate ? new Date(taskB.dueDate).getTime() : Infinity;
        } else if (sortBy === 'sortOrder') {
          valA = taskA.sortOrder;
          valB = taskB.sortOrder;
        } else {
          valA = new Date(taskA.createdAt).getTime();
          valB = new Date(taskB.createdAt).getTime();
        }

        if (valA < valB) return sortDir === 'asc' ? -1 : 1;
        if (valA > valB) return sortDir === 'asc' ? 1 : -1;
        return 0;
      });

      // 8. Attachments population
      const allAttachments = await db.getAll('attachments');
      const activeAttachments = allAttachments.filter((att) => att.deletedAt === null);

      // Populate local blobUrl if blob is present in files store
      for (const att of activeAttachments) {
        if (!att.blobUrl && att.filePath) {
          const fileRecord = await db.get('files', att.filePath);
          if (fileRecord && fileRecord.blob) {
            att.blobUrl = URL.createObjectURL(fileRecord.blob);
          }
        }
      }

      allTasks.forEach((taskItem) => {
        taskItem.attachments = activeAttachments.filter((att) => att.taskId === taskItem.id);
      });

      // 9. Pagination
      const page = Math.max(1, filter?.page || 1);
      const limit = Math.max(1, filter?.limit || 10);
      const total = allTasks.length;
      const totalPages = Math.ceil(total / limit) || 1;
      const startIndex = (page - 1) * limit;
      const paginatedItems = allTasks.slice(startIndex, startIndex + limit);

      return {
        success: true,
        data: {
          items: paginatedItems,
          total,
          page,
          limit,
          totalPages
        }
      };
    } catch (error) {
      console.error('IndexedDbTaskAdapter.findMany error:', error);
      return {
        success: false,
        data: { items: [], total: 0, page: 1, limit: 10, totalPages: 0 },
        error: 'Gagal memuat daftar tugas dari IndexedDB'
      };
    }
  }

  async findById(id: string): Promise<ApiResponse<Task | null>> {
    try {
      const db = await getDb();
      const task: Task | undefined = await db.get('tasks', id);
      if (!task || task.deletedAt !== null) {
        return { success: true, data: null };
      }

      const allAttachments = await db.getAll('attachments');
      const activeAttachments = allAttachments.filter((att) => att.taskId === task.id && att.deletedAt === null);
      for (const att of activeAttachments) {
        if (!att.blobUrl && att.filePath) {
          const fileRecord = await db.get('files', att.filePath);
          if (fileRecord && fileRecord.blob) {
            att.blobUrl = URL.createObjectURL(fileRecord.blob);
          }
        }
      }
      task.attachments = activeAttachments;

      return { success: true, data: task };
    } catch (error) {
      console.error('IndexedDbTaskAdapter.findById error:', error);
      return { success: false, data: null, error: 'Gagal mengambil data tugas' };
    }
  }

  async create(dto: CreateTaskDto, actorId: string): Promise<ApiResponse<Task>> {
    try {
      const db = await getDb();
      const now = new Date().toISOString();
      const newTask: Task = {
        id: 'task_' + Math.random().toString(36).substring(2, 9) + Date.now().toString(36),
        userId: actorId,
        title: dto.title,
        description: dto.description || null,
        quadrant: dto.quadrant || 'DO_FIRST',
        status: 'TODO',
        dueDate: dto.dueDate ? new Date(dto.dueDate).toISOString() : null,
        completedAt: null,
        sortOrder: 0,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
        createdBy: actorId,
        updatedBy: actorId,
        deletedBy: null,
        attachments: []
      };

      await db.put('tasks', newTask);
      return { success: true, data: newTask, message: 'Tugas berhasil ditambahkan' };
    } catch (error) {
      console.error('IndexedDbTaskAdapter.create error:', error);
      return { success: false, data: null as unknown as Task, error: 'Gagal menyimpan tugas baru' };
    }
  }

  async update(id: string, dto: UpdateTaskDto, actorId: string): Promise<ApiResponse<Task>> {
    try {
      const db = await getDb();
      const existing: Task | undefined = await db.get('tasks', id);
      if (!existing || existing.deletedAt !== null) {
        return { success: false, data: null as unknown as Task, error: 'Tugas tidak ditemukan' };
      }

      const now = new Date().toISOString();
      const updated: Task = {
        ...existing,
        title: dto.title !== undefined ? dto.title : existing.title,
        description: dto.description !== undefined ? dto.description : existing.description,
        quadrant: dto.quadrant !== undefined ? dto.quadrant : existing.quadrant,
        status: dto.status !== undefined ? dto.status : existing.status,
        dueDate: dto.dueDate !== undefined ? (dto.dueDate ? new Date(dto.dueDate).toISOString() : null) : existing.dueDate,
        completedAt: dto.completedAt !== undefined ? (dto.completedAt ? new Date(dto.completedAt).toISOString() : null) : existing.completedAt,
        sortOrder: dto.sortOrder !== undefined ? dto.sortOrder : existing.sortOrder,
        updatedAt: now,
        updatedBy: actorId
      };

      await db.put('tasks', updated);
      return { success: true, data: updated, message: 'Tugas berhasil diperbarui' };
    } catch (error) {
      console.error('IndexedDbTaskAdapter.update error:', error);
      return { success: false, data: null as unknown as Task, error: 'Gagal memperbarui tugas' };
    }
  }

  async softDelete(id: string, actorId: string): Promise<ApiResponse<boolean>> {
    try {
      const db = await getDb();
      const existing: Task | undefined = await db.get('tasks', id);
      if (!existing) {
        return { success: false, data: false, error: 'Tugas tidak ditemukan' };
      }

      const now = new Date().toISOString();
      existing.deletedAt = now;
      existing.deletedBy = actorId;
      existing.updatedAt = now;

      await db.put('tasks', existing);
      return { success: true, data: true, message: 'Tugas berhasil dipindahkan ke arsip' };
    } catch (error) {
      console.error('IndexedDbTaskAdapter.softDelete error:', error);
      return { success: false, data: false, error: 'Gagal menghapus tugas' };
    }
  }

  async moveQuadrant(id: string, quadrant: TaskQuadrant, actorId: string): Promise<ApiResponse<Task>> {
    try {
      const db = await getDb();
      const existing: Task | undefined = await db.get('tasks', id);
      if (!existing || existing.deletedAt !== null) {
        return { success: false, data: null as unknown as Task, error: 'Tugas tidak ditemukan' };
      }

      const now = new Date().toISOString();
      existing.quadrant = quadrant;
      existing.updatedAt = now;
      existing.updatedBy = actorId;

      await db.put('tasks', existing);
      return { success: true, data: existing, message: 'Kuadran tugas berhasil dipindahkan' };
    } catch (error) {
      console.error('IndexedDbTaskAdapter.moveQuadrant error:', error);
      return { success: false, data: null as unknown as Task, error: 'Gagal memindahkan kuadran tugas' };
    }
  }

  async toggleComplete(id: string, actorId: string): Promise<ApiResponse<Task>> {
    try {
      const db = await getDb();
      const existing: Task | undefined = await db.get('tasks', id);
      if (!existing || existing.deletedAt !== null) {
        return { success: false, data: null as unknown as Task, error: 'Tugas tidak ditemukan' };
      }

      const now = new Date().toISOString();
      const isCurrentlyDone = existing.status === 'DONE';

      existing.status = isCurrentlyDone ? 'TODO' : 'DONE';
      existing.completedAt = isCurrentlyDone ? null : now;
      existing.updatedAt = now;
      existing.updatedBy = actorId;

      await db.put('tasks', existing);
      return {
        success: true,
        data: existing,
        message: isCurrentlyDone ? 'Tugas ditandai belum selesai' : 'Selamat! Tugas berhasil diselesaikan'
      };
    } catch (error) {
      console.error('IndexedDbTaskAdapter.toggleComplete error:', error);
      return { success: false, data: null as unknown as Task, error: 'Gagal mengubah status tugas' };
    }
  }

  async restore(id: string, actorId: string): Promise<ApiResponse<Task>> {
    try {
      const db = await getDb();
      const existing: Task | undefined = await db.get('tasks', id);
      if (!existing) {
        return { success: false, data: null as unknown as Task, error: 'Tugas tidak ditemukan' };
      }

      const now = new Date().toISOString();
      existing.deletedAt = null;
      existing.deletedBy = null;
      existing.updatedAt = now;
      existing.updatedBy = actorId;

      await db.put('tasks', existing);
      return { success: true, data: existing, message: 'Tugas berhasil dipulihkan' };
    } catch (error) {
      console.error('IndexedDbTaskAdapter.restore error:', error);
      return { success: false, data: null as unknown as Task, error: 'Gagal memulihkan tugas' };
    }
  }
}
