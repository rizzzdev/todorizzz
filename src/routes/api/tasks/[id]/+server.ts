import type { RequestHandler } from './$types';
import { container } from '$lib/container';

export const GET: RequestHandler = async ({ params }) => {
  const id = params.id;

  // 1. Cek apakah ini ID Task Lifecycle (Progress Polling)
  const lifecycleResult = await container.taskLifecycleService.getTaskStatus(id);
  if (lifecycleResult.success && lifecycleResult.data) {
    return new Response(JSON.stringify(lifecycleResult.data), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // 2. Jika bukan, cari Task Domain biasa
  const taskResult = await container.taskService.findById(id);
  if (taskResult.success && taskResult.data) {
    return new Response(JSON.stringify(taskResult), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  return new Response(JSON.stringify({ error: 'Data atau task tidak ditemukan' }), {
    status: 404,
    headers: { 'Content-Type': 'application/json' }
  });
};

export const PUT: RequestHandler = async ({ params, request, locals }) => {
  const actorId = locals.userSessionId || 'anonymous';
  try {
    const body = await request.json();
    const updateResult = await container.taskService.update(params.id, body, actorId);
    return new Response(JSON.stringify(updateResult), {
      status: updateResult.success ? 200 : 400,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error: unknown) {
    return new Response(
      JSON.stringify({ success: false, error: error instanceof Error ? error.message : 'Invalid payload' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }
};

export const DELETE: RequestHandler = async ({ params, locals }) => {
  const actorId = locals.userSessionId || 'anonymous';
  const deleteResult = await container.taskService.softDelete(params.id, actorId);

  return new Response(JSON.stringify(deleteResult), {
    status: deleteResult.success ? 200 : 400,
    headers: { 'Content-Type': 'application/json' }
  });
};
