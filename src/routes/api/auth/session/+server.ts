import type { RequestHandler } from './$types';
import { container } from '$lib/container';

export const GET: RequestHandler = async ({ locals, cookies }) => {
  const token = cookies.get('session_token');
  if (!token || !locals.user) {
    return new Response(JSON.stringify({ success: true, data: null }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const session = {
    user: locals.user,
    token,
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
  };

  return new Response(JSON.stringify({ success: true, data: session }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' }
  });
};
