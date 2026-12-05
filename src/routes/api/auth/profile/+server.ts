import type { RequestHandler } from './$types';
import { container } from '$lib/container';

export const PUT: RequestHandler = async ({ request, locals }) => {
  if (!locals.userSessionId) {
    return new Response(JSON.stringify({ success: false, error: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  try {
    const body = await request.json();
    const updateResult = await container.authService.updateProfile(locals.userSessionId, body);
    return new Response(JSON.stringify(updateResult), {
      status: updateResult.success ? 200 : 400,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error: unknown) {
    return new Response(
      JSON.stringify({ success: false, error: error instanceof Error ? error.message : 'Invalid request' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }
};
