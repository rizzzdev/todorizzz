import type { Handle } from '@sveltejs/kit';
import { container } from '$lib/container';
import { logger } from '$lib/server/logger';
import { authRateLimiter, apiRateLimiter } from '$lib/server/rate-limiter';

export const handle: Handle = async ({ event, resolve }) => {
  const startTime = performance.now();
  event.locals.requestId = crypto.randomUUID();

  const clientIp = event.getClientAddress ? event.getClientAddress() : '127.0.0.1';
  const pathname = event.url.pathname;
  const isPostOrMutation = event.request.method === 'POST';

  // 1. Rate Limiter Security Check
  if (isPostOrMutation && (pathname.startsWith('/auth/login') || pathname.startsWith('/auth/register'))) {
    const rateLimit = authRateLimiter.consume(`auth_${clientIp}`);
    if (!rateLimit.allowed) {
      logger.warn('Rate limit exceeded for authentication attempt', {
        requestId: event.locals.requestId,
        ip: clientIp,
        path: pathname,
        retryAfter: rateLimit.retryAfterSeconds
      });

      return new Response(
        JSON.stringify({
          error: 'Terlalu banyak percobaan. Harap tunggu beberapa saat.',
          retryAfter: rateLimit.retryAfterSeconds
        }),
        {
          status: 429,
          headers: {
            'Content-Type': 'application/json',
            'Retry-After': String(rateLimit.retryAfterSeconds)
          }
        }
      );
    }
  } else if (pathname.startsWith('/api/')) {
    const rateLimit = apiRateLimiter.consume(`api_${clientIp}`);
    if (!rateLimit.allowed) {
      return new Response(
        JSON.stringify({
          error: 'Batas pemanggilan API terlampaui.',
          retryAfter: rateLimit.retryAfterSeconds
        }),
        {
          status: 429,
          headers: {
            'Content-Type': 'application/json',
            'Retry-After': String(rateLimit.retryAfterSeconds)
          }
        }
      );
    }
  }

  // 2. Cryptographic Session Token Verification (Zero Raw Cookie Trust)
  const sessionToken = event.cookies.get('session_token');
  if (sessionToken) {
    try {
      const validated = await container.authService.validateSessionToken(sessionToken);
      if (validated) {
        event.locals.userSessionId = validated.userId;
        event.locals.userRole = validated.role;
        event.locals.user = validated.user;
      } else {
        // Token invalid atau kadaluarsa: hapus cookie
        event.cookies.delete('session_token', { path: '/' });
      }
    } catch (error: unknown) {
      logger.error('Error saat validasi session token di hooks', {
        requestId: event.locals.requestId,
        error
      });
      event.cookies.delete('session_token', { path: '/' });
    }
  }

  // 3. Resolve Request
  const response = await resolve(event);

  // 4. Security Headers Injection (OWASP Compliance)
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  response.headers.set('X-XSS-Protection', '1; mode=block');
  response.headers.set(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob:; connect-src 'self';"
  );

  // 5. Structured JSON Logging
  const durationMs = Math.round(performance.now() - startTime);
  logger.info('HTTP Request handled', {
    requestId: event.locals.requestId,
    method: event.request.method,
    path: pathname,
    statusCode: response.status,
    durationMs,
    ip: clientIp,
    userId: event.locals.userSessionId
  });

  return response;
};
