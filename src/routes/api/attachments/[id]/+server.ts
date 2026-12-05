import type { RequestHandler } from './$types';
import { container } from '$lib/container';

export const DELETE: RequestHandler = async ({ params, locals }) => {
  const actorId = locals.userSessionId || 'user_demo_default';
  const deleteResult = await container.attachmentService.softDelete(params.id, actorId);

  return new Response(JSON.stringify(deleteResult), {
    status: deleteResult.success ? 200 : 400,
    headers: { 'Content-Type': 'application/json' }
  });
};
