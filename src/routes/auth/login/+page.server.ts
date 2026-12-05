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
    const username = (formData.get('username') as string)?.trim();
    const password = (formData.get('password') as string)?.trim();

    if (!username) {
      // Zero-Credential Echo: Larang mengembalikan password ke client!
      return fail(400, { username, error: 'Username wajib diisi' });
    }

    const loginResult = await container.authService.login({
      username,
      password: password || undefined
    });

    if (!loginResult.success || !loginResult.data) {
      // Zero-Credential Echo: Hanya kembalikan username, JANGAN kembalikan password!
      return fail(400, {
        username,
        error: loginResult.error || 'Nama pengguna atau kata sandi tidak sesuai'
      });
    }

    cookies.set('session_token', loginResult.data.token, {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 60 * 60 * 24 * 7 // 7 hari
    });

    throw redirect(303, '/matrix');
  },

  login: async ({ request, cookies }) => {
    const formData = await request.formData();
    const username = (formData.get('username') as string)?.trim();
    const password = (formData.get('password') as string)?.trim();

    if (!username) {
      return fail(400, { username, error: 'Username wajib diisi' });
    }

    const loginResult = await container.authService.login({
      username,
      password: password || undefined
    });

    if (!loginResult.success || !loginResult.data) {
      return fail(400, {
        username,
        error: loginResult.error || 'Nama pengguna atau kata sandi tidak sesuai'
      });
    }

    cookies.set('session_token', loginResult.data.token, {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 60 * 60 * 24 * 7
    });

    throw redirect(303, '/matrix');
  }
};
