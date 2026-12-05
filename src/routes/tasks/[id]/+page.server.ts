import { container } from '$lib/container';
import { error, fail, redirect } from '@sveltejs/kit';
import type { PageServerLoad, Actions } from './$types';
import type { TaskQuadrant, TaskStatus } from '$lib/modules/tasks/types';

export const load: PageServerLoad = async ({ params, depends }) => {
  depends('app:task-detail');
  depends('app:tasks');

  const taskRes = await container.taskService.findById(params.id);
  if (!taskRes.success || !taskRes.data) {
    throw error(404, 'Tugas tidak ditemukan atau telah dihapus');
  }

  const attachmentsRes = await container.attachmentService.findByTaskId(params.id);

  return {
    task: taskRes.data,
    attachments: attachmentsRes.data || []
  };
};

export const actions: Actions = {
  update: async ({ params, request, locals }) => {
    const actorId = locals.userSessionId || 'user_demo_default';
    const formData = await request.formData();

    const title = (formData.get('title') as string)?.trim();
    const description = (formData.get('description') as string)?.trim() || null;
    const quadrant = formData.get('quadrant') as TaskQuadrant;
    const status = formData.get('status') as TaskStatus;
    const dueDate = (formData.get('dueDate') as string)?.trim() || null;

    if (!title) {
      return fail(400, { error: 'Judul tugas wajib diisi' });
    }

    const updateResult = await container.taskService.update(
      params.id,
      { title, description, quadrant, status, dueDate },
      actorId
    );

    if (!updateResult.success) {
      return fail(400, { error: updateResult.error || 'Gagal memperbarui tugas' });
    }

    return { success: true, task: updateResult.data };
  },

  delete: async ({ params, locals }) => {
    const actorId = locals.userSessionId || 'user_demo_default';
    const deleteResult = await container.taskService.softDelete(params.id, actorId);

    if (!deleteResult.success) {
      return fail(400, { error: deleteResult.error || 'Gagal menghapus tugas' });
    }

    throw redirect(303, '/tasks');
  },

  uploadAttachment: async ({ params, request, locals }) => {
    const actorId = locals.userSessionId || 'user_demo_default';
    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file || file.size === 0) {
      return fail(400, { error: 'Pilih berkas yang valid untuk diunggah' });
    }

    const uploadResult = await container.attachmentService.create(
      {
        taskId: params.id,
        fileName: file.name,
        fileSize: file.size,
        fileType: file.type || 'application/octet-stream',
        fileBlob: file
      },
      actorId
    );

    if (!uploadResult.success) {
      return fail(400, { error: uploadResult.error || 'Gagal mengunggah berkas' });
    }

    return { success: true, attachment: uploadResult.data };
  },

  deleteAttachment: async ({ request, locals }) => {
    const actorId = locals.userSessionId || 'user_demo_default';
    const formData = await request.formData();
    const attachmentId = formData.get('attachmentId') as string;

    if (!attachmentId) {
      return fail(400, { error: 'ID lampiran diperlukan' });
    }

    const deleteAttachmentResult = await container.attachmentService.softDelete(attachmentId, actorId);
    if (!deleteAttachmentResult.success) {
      return fail(400, { error: deleteAttachmentResult.error || 'Gagal menghapus lampiran' });
    }

    return { success: true };
  }
};
