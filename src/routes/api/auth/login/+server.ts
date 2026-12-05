import type { RequestHandler } from './$types';
import { container } from '$lib/container';

export const POST: RequestHandler = async ({ request, cookies }) => {
  try {
    const body = await request.json();
    const { username, password } = body;

    const loginResult = await container.authService.login({
      username: (username || '').trim(),
      password: password || undefined
    });

    if (!loginResult.success || !loginResult.data) {
      return new Response(
        JSON.stringify({
          success: false,
          error: loginResult.error || 'Nama pengguna atau kata sandi tidak valid'
        }),
        { status: 401, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Set secure HTTP-only cookie
    cookies.set('session_token', loginResult.data.token, {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 60 * 60 * 24 * 7 // 7 days
    });

    return new Response(JSON.stringify(loginResult), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error: unknown) {
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : 'Terjadi kesalahan saat masuk'
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
};
