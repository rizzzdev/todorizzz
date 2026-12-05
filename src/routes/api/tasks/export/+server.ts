import type { RequestHandler } from './$types';
import { container } from '$lib/container';

export const GET: RequestHandler = async ({ locals }) => {
  const userId = locals.userSessionId;

  // Start asynchronous lifecycle progress task
  const lifecycleRes = await container.taskLifecycleService.startTask('Export Tasks Data', (progress) => {
    // progress callback
  });

  const tasksResult = await container.taskService.findMany({
    limit: 10000,
    includeDeleted: false,
    userId
  });

  const tasks = tasksResult.data?.items || [];
  const exportData = {
    app: 'Todorizzz',
    version: '1.0',
    exportedAt: new Date().toISOString(),
    totalTasks: tasks.length,
    tasks
  };

  return new Response(JSON.stringify({
    success: true,
    lifecycleTaskId: lifecycleRes.data?.id,
    data: exportData
  }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' }
  });
};
