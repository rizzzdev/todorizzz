import type { RequestHandler } from './$types';
import { container } from '$lib/container';

export const POST: RequestHandler = async ({ cookies }) => {
  const sessionToken = cookies.get('session_token');
  if (sessionToken) {
    await container.authService.logout();
    cookies.delete('session_token', { path: '/' });
  }

  return new Response(JSON.stringify({ success: true, message: 'Berhasil keluar' }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' }
  });
};
