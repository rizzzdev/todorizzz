import type { RequestHandler } from './$types';
import { container } from '$lib/container';

export const POST: RequestHandler = async ({ request, cookies }) => {
  try {
    const body = await request.json();
    const { username, password, fullName, email } = body;

    const registrationResult = await container.authService.register({
      username: (username || '').trim(),
      password: (password || '').trim(),
      fullName: (fullName || '').trim(),
      email: email ? (email as string).trim() : null
    });

    if (!registrationResult.success || !registrationResult.data) {
      return new Response(
        JSON.stringify({
          success: false,
          error: registrationResult.error || 'Pendaftaran gagal'
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Set secure HTTP-only cookie
    cookies.set('session_token', registrationResult.data.token, {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 60 * 60 * 24 * 7
    });

    return new Response(JSON.stringify(registrationResult), {
      status: 201,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error: unknown) {
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : 'Terjadi kesalahan saat mendaftar'
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
};
