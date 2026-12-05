import type { RequestHandler } from './$types';
import { container } from '$lib/container';
import type { TaskQuadrant, TaskStatus } from '$lib/modules/tasks/types';

export const GET: RequestHandler = async ({ url, locals }) => {
  const page = Number(url.searchParams.get('page')) || 1;
  const limit = Number(url.searchParams.get('limit')) || 20;
  const search = url.searchParams.get('search') || undefined;
  const quadrant = (url.searchParams.get('quadrant') as TaskQuadrant | 'ALL') || 'ALL';
  const status = (url.searchParams.get('status') as TaskStatus | 'ALL' | 'ACTIVE') || 'ALL';
  const dueDateFilter = (url.searchParams.get('dueDateFilter') as 'ALL' | 'OVERDUE' | 'TODAY' | 'THIS_WEEK' | 'UPCOMING' | 'NO_DATE') || 'ALL';
  const sortBy = (url.searchParams.get('sortBy') as 'dueDate' | 'createdAt') || 'createdAt';
  const sortDir = (url.searchParams.get('sortDir') as 'asc' | 'desc') || 'desc';
  const includeDeleted = url.searchParams.get('includeDeleted') === 'true';

  const userId = locals.userSessionId || undefined;

  const taskResponse = await container.taskService.findMany({
    page,
    limit,
    search,
    quadrant,
    status,
    dueDateFilter,
    sortBy,
    sortDir,
    includeDeleted,
    userId
  });

  return new Response(JSON.stringify(taskResponse), {
    status: 200,
    headers: { 'Content-Type': 'application/json' }
  });
};

export const POST: RequestHandler = async ({ request, locals }) => {
  const actorId = locals.userSessionId || 'anonymous';
  try {
    const body = await request.json();
    const creationResult = await container.taskService.create(body, actorId);
    return new Response(JSON.stringify(creationResult), {
      status: creationResult.success ? 201 : 400,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error: unknown) {
    return new Response(
      JSON.stringify({ success: false, error: error instanceof Error ? error.message : 'Invalid request body' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }
};

export const PATCH: RequestHandler = async ({ request, locals }) => {
  const actorId = locals.userSessionId || 'anonymous';
  try {
    const body = await request.json();
    const { action, taskId, quadrant } = body;

    if (action === 'moveQuadrant' && taskId && quadrant) {
      const moveResult = await container.taskService.moveQuadrant(taskId, quadrant, actorId);
      return new Response(JSON.stringify(moveResult), { status: moveResult.success ? 200 : 400, headers: { 'Content-Type': 'application/json' } });
    }

    if (action === 'toggleComplete' && taskId) {
      const toggleResult = await container.taskService.toggleComplete(taskId, actorId);
      return new Response(JSON.stringify(toggleResult), { status: toggleResult.success ? 200 : 400, headers: { 'Content-Type': 'application/json' } });
    }

    if (action === 'restore' && taskId) {
      const restoreResult = await container.taskService.restore(taskId, actorId);
      return new Response(JSON.stringify(restoreResult), { status: restoreResult.success ? 200 : 400, headers: { 'Content-Type': 'application/json' } });
    }

    return new Response(
      JSON.stringify({ success: false, error: `Action '${action}' tidak dikenali` }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (error: unknown) {
    return new Response(
      JSON.stringify({ success: false, error: error instanceof Error ? error.message : 'Invalid request body' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }
};
