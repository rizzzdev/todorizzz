import { container } from '$lib/container';
import { redirect } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ url, depends, locals, cookies }) => {
  depends('app:tasks');
  const isAuthRoute = url.pathname.startsWith('/auth');

  let session = null;
  if (locals.user && locals.userSessionId) {
    const token = cookies.get('session_token') || '';
    session = {
      user: locals.user,
      token,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
    };
  } else {
    const sessionRes = await container.authService.getCurrentSession();
    session = sessionRes.data;
  }

  // Proteksi rute: Pengguna belum login dialihkan ke /auth/login
  if (!session && !isAuthRoute) {
    throw redirect(307, '/auth/login');
  }

  // Proteksi rute: Pengguna sudah login dialihkan ke /matrix jika membuka halaman auth
  if (session && isAuthRoute) {
    throw redirect(307, '/matrix');
  }

  let taskCounts = { completedToday: 0, totalActive: 0 };
  if (session) {
    try {
      const tasksRes = await container.taskService.findMany({ limit: 1000, userId: session.user.id });
      if (tasksRes.success && tasksRes.data) {
        const items = tasksRes.data.items;
        taskCounts = {
          completedToday: items.filter((taskItem) => taskItem.status === 'DONE').length,
          totalActive: items.filter((taskItem) => taskItem.status !== 'DONE').length
        };
      }
    } catch {
      // ignore
    }
  }

  return {
    session,
    taskCounts
  };
};
