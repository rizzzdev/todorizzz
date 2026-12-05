import type { RequestHandler } from './$types';
import { container } from '$lib/container';
import type { Task } from '$lib/modules/tasks/types';

export const POST: RequestHandler = async ({ request, locals }) => {
  const actorId = locals.userSessionId || 'user_demo_default';
  try {
    const payload = await request.json();
    const tasksToImport: Partial<Task>[] = Array.isArray(payload)
      ? payload
      : Array.isArray(payload.tasks)
      ? payload.tasks
      : [];

    if (tasksToImport.length === 0) {
      return new Response(JSON.stringify({ success: false, error: 'Tidak ada data task yang valid' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const lifecycleTask = await container.taskLifecycleService.startTask(`Import ${tasksToImport.length} Tasks`);

    let importedCount = 0;
    for (const taskItem of tasksToImport) {
      if (taskItem.title) {
        await container.taskService.create(
          {
            title: taskItem.title,
            description: taskItem.description || null,
            quadrant: taskItem.quadrant || 'DO_FIRST',
            dueDate: taskItem.dueDate || null
          },
          actorId
        );
        importedCount++;
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        importedCount,
        lifecycleTaskId: lifecycleTask.data?.id
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (error: unknown) {
    return new Response(
      JSON.stringify({ success: false, error: error instanceof Error ? error.message : 'Gagal memproses import' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }
};
