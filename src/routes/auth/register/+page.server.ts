import { container } from '$lib/container';
import { fail, redirect } from '@sveltejs/kit';
import type { PageServerLoad, Actions } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
  if (locals.user) {
    throw redirect(307, '/matrix');
  }
  return {};
};

export const actions: Actions = {
  default: async ({ request, cookies }) => {
    const formData = await request.formData();
    const fullName = (formData.get('fullName') as string)?.trim();
    const username = (formData.get('username') as string)?.trim();
    const email = (formData.get('email') as string)?.trim() || null;
    const password = (formData.get('password') as string)?.trim();

    if (!username || !fullName) {
      // Zero-Credential Echo: Larang mengembalikan password ke browser
      return fail(400, {
        fullName,
        username,
        email,
        error: 'Nama lengkap dan username wajib diisi'
      });
    }

    const registerResult = await container.authService.register({
      fullName,
      username,
      email,
      password: password || undefined
    });

    if (!registerResult.success || !registerResult.data) {
      // Zero-Credential Echo
      return fail(400, {
        fullName,
        username,
        email,
        error: registerResult.error || 'Pendaftaran gagal'
      });
    }

    cookies.set('session_token', registerResult.data.token, {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 60 * 60 * 24 * 7
    });

    throw redirect(303, '/matrix');
  },

  register: async ({ request, cookies }) => {
    const formData = await request.formData();
    const fullName = (formData.get('fullName') as string)?.trim();
    const username = (formData.get('username') as string)?.trim();
    const email = (formData.get('email') as string)?.trim() || null;
    const password = (formData.get('password') as string)?.trim();

    if (!username || !fullName) {
      return fail(400, {
        fullName,
        username,
        email,
        error: 'Nama lengkap dan username wajib diisi'
      });
    }

    const registerResult = await container.authService.register({
      fullName,
      username,
      email,
      password: password || undefined
    });

    if (!registerResult.success || !registerResult.data) {
      return fail(400, {
        fullName,
        username,
        email,
        error: registerResult.error || 'Pendaftaran gagal'
      });
    }

    cookies.set('session_token', registerResult.data.token, {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 60 * 60 * 24 * 7
    });

    throw redirect(303, '/matrix');
  }
};
