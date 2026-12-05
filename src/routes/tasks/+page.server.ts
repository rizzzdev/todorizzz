import { container } from '$lib/container';
import { fail } from '@sveltejs/kit';
import type { PageServerLoad, Actions } from './$types';
import type { TaskQuadrant, TaskStatus } from '$lib/modules/tasks/types';

export const load: PageServerLoad = async ({ url, locals }) => {
  const page = Number(url.searchParams.get('page')) || 1;
  const limit = Number(url.searchParams.get('limit')) || 10;
  const search = url.searchParams.get('search') || undefined;
  const quadrant = (url.searchParams.get('quadrant') as TaskQuadrant | 'ALL') || 'ALL';
  const status = (url.searchParams.get('status') as TaskStatus | 'ALL' | 'ACTIVE') || 'ALL';
  const dueDateFilter = (url.searchParams.get('dueDateFilter') as 'ALL' | 'OVERDUE' | 'TODAY' | 'THIS_WEEK' | 'UPCOMING' | 'NO_DATE') || 'ALL';
  const sortBy = (url.searchParams.get('sortBy') as 'dueDate' | 'createdAt') || 'createdAt';
  const sortDir = (url.searchParams.get('sortDir') as 'asc' | 'desc') || 'desc';

  const userId = locals.userSessionId;

  const response = await container.taskService.findMany({
    page,
    limit,
    search,
    quadrant,
    status,
    dueDateFilter,
    sortBy,
    sortDir,
    includeDeleted: false,
    userId
  });

  return {
    taskData: response.data,
    query: {
      page,
      limit,
      search: search || '',
      quadrant,
      status,
      dueDateFilter,
      sortBy,
      sortDir
    }
  };
};

export const actions: Actions = {
  create: async ({ request, locals }) => {
    const actorId = locals.userSessionId || 'user_demo_default';
    const formData = await request.formData();

    const title = (formData.get('title') as string)?.trim();
    const description = (formData.get('description') as string)?.trim() || null;
    const quadrant = (formData.get('quadrant') as TaskQuadrant) || 'DO_FIRST';
    const dueDate = (formData.get('dueDate') as string)?.trim() || null;
    const attachmentFile = formData.get('attachmentFile') as File | null;

    if (!title) {
      return fail(400, { error: 'Judul tugas wajib diisi' });
    }

    const createRes = await container.taskService.create(
      { title, description, quadrant, dueDate },
      actorId
    );

    if (!createRes.success) {
      return fail(400, { error: createRes.error || 'Gagal membuat tugas' });
    }

    if (attachmentFile && attachmentFile.size > 0) {
      await container.attachmentService.create(
        {
          taskId: createRes.data.id,
          fileName: attachmentFile.name,
          fileSize: attachmentFile.size,
          fileType: attachmentFile.type,
          fileBlob: attachmentFile
        },
        actorId
      );
    }

    return { success: true, task: createRes.data };
  },

  update: async ({ request, locals }) => {
    const actorId = locals.userSessionId || 'user_demo_default';
    const formData = await request.formData();
    const id = formData.get('id') as string;
    const title = (formData.get('title') as string)?.trim();
    const description = (formData.get('description') as string)?.trim() || null;
    const quadrant = formData.get('quadrant') as TaskQuadrant;
    const status = formData.get('status') as TaskStatus;
    const dueDate = (formData.get('dueDate') as string)?.trim() || null;
    const attachmentFile = formData.get('attachmentFile') as File | null;

    if (!id || !title) {
      return fail(400, { error: 'ID dan Judul tugas wajib diisi' });
    }

    const updateRes = await container.taskService.update(
      id,
      { title, description, quadrant, status, dueDate },
      actorId
    );

    if (!updateRes.success) {
      return fail(400, { error: updateRes.error || 'Gagal memperbarui tugas' });
    }

    if (attachmentFile && attachmentFile.size > 0) {
      await container.attachmentService.create(
        {
          taskId: id,
          fileName: attachmentFile.name,
          fileSize: attachmentFile.size,
          fileType: attachmentFile.type,
          fileBlob: attachmentFile
        },
        actorId
      );
    }

    return { success: true, task: updateRes.data };
  },

  delete: async ({ request, locals }) => {
    const actorId = locals.userSessionId || 'user_demo_default';
    const formData = await request.formData();
    const id = formData.get('id') as string;

    if (!id) {
      return fail(400, { error: 'ID tugas diperlukan' });
    }

    const deleteResult = await container.taskService.softDelete(id, actorId);
    if (!deleteResult.success) {
      return fail(400, { error: deleteResult.error || 'Gagal menghapus tugas' });
    }

    return { success: true };
  },

  toggleComplete: async ({ request, locals }) => {
    const actorId = locals.userSessionId || 'user_demo_default';
    const formData = await request.formData();
    const id = formData.get('id') as string;

    if (!id) {
      return fail(400, { error: 'ID tugas diperlukan' });
    }

    const toggleResult = await container.taskService.toggleComplete(id, actorId);
    if (!toggleResult.success) {
      return fail(400, { error: toggleResult.error || 'Gagal mengubah status tugas' });
    }

    return { success: true, task: toggleResult.data };
  }
};
