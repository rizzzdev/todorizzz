import { container } from '$lib/container';
import { fail, redirect } from '@sveltejs/kit';
import type { PageServerLoad, Actions } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
  let user = locals.user || null;
  if (!user) {
    const sessionRes = await container.authService.getCurrentSession();
    user = sessionRes.data?.user || null;
  }

  return {
    currentUser: user
  };
};

export const actions: Actions = {
  updateProfile: async ({ request, locals }) => {
    if (!locals.userSessionId) {
      return fail(401, { error: 'Sesi pengguna tidak valid' });
    }

    const formData = await request.formData();
    const fullName = (formData.get('fullName') as string)?.trim();
    const username = (formData.get('username') as string)?.trim();
    const newPassword = (formData.get('newPassword') as string)?.trim();

    if (!fullName || fullName.length < 2) {
      return fail(400, { error: 'Nama lengkap minimal 2 karakter' });
    }

    if (!username || username.length < 3) {
      return fail(400, { error: 'Username minimal 3 karakter' });
    }

    const updateResult = await container.authService.updateProfile(locals.userSessionId, {
      fullName,
      username,
      password: newPassword || undefined
    });

    if (!updateResult.success) {
      return fail(400, { error: updateResult.error || 'Gagal memperbarui profil' });
    }

    return { success: true, user: updateResult.data };
  },

  logout: async ({ cookies }) => {
    const sessionToken = cookies.get('session_token');
    if (sessionToken) {
      await container.authService.logout();
      cookies.delete('session_token', { path: '/' });
    }
    throw redirect(303, '/auth/login');
  }
};
