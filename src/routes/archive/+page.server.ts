import { container } from '$lib/container';
import { fail } from '@sveltejs/kit';
import type { PageServerLoad, Actions } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
  const userId = locals.userSessionId;
  const [completedRes, archivedRes] = await Promise.all([
    container.taskService.findMany({ status: 'DONE', limit: 100, includeDeleted: false, userId }),
    container.taskService.findMany({ includeDeleted: true, limit: 100, userId })
  ]);

  const allItems = archivedRes.data?.items || [];
  // Filter tugas yang benar-benar telah di-soft-delete
  const archivedOnly = allItems.filter((taskItem) => taskItem.deletedAt !== null);

  return {
    completedTasks: completedRes.data?.items || [],
    archivedTasks: archivedOnly
  };
};

export const actions: Actions = {
  restore: async ({ request, locals }) => {
    const actorId = locals.userSessionId || 'user_demo_default';
    const formData = await request.formData();
    const id = formData.get('id') as string;

    if (!id) {
      return fail(400, { error: 'ID tugas diperlukan' });
    }

    const restoreResult = await container.taskService.restore(id, actorId);
    if (!restoreResult.success) {
      return fail(400, { error: restoreResult.error || 'Gagal memulihkan tugas' });
    }

    return { success: true, task: restoreResult.data };
  }
};
