/**
 * Client-Side Rate Limiter Utility for Todorizzz
 * Prevents brute force login/register spam with a sliding time window.
 */

export interface RateLimitResult {
  allowed: boolean;
  remainingAttempts: number;
  retryAfterSeconds: number;
}

const STORAGE_PREFIX = 'todorizzz_ratelimit_';

/**
 * Checks whether an action is permitted under the rate limit without recording a new attempt.
 */
export function checkRateLimit(
  actionKey: string,
  maxAttempts: number = 5,
  windowMs: number = 60000
): RateLimitResult {
  if (typeof window === 'undefined') {
    return { allowed: true, remainingAttempts: maxAttempts, retryAfterSeconds: 0 };
  }

  const storageKey = STORAGE_PREFIX + actionKey;
  const raw = localStorage.getItem(storageKey);
  const now = Date.now();

  let timestamps: number[] = [];
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        timestamps = parsed.filter((timestamp) => typeof timestamp === 'number' && now - timestamp < windowMs);
      }
    } catch {
      timestamps = [];
    }
  }

  if (timestamps.length >= maxAttempts) {
    const oldest = timestamps[0];
    const retryAfterMs = Math.max(0, oldest + windowMs - now);
    const retryAfterSeconds = Math.max(1, Math.ceil(retryAfterMs / 1000));
    return {
      allowed: false,
      remainingAttempts: 0,
      retryAfterSeconds
    };
  }

  return {
    allowed: true,
    remainingAttempts: Math.max(0, maxAttempts - timestamps.length),
    retryAfterSeconds: 0
  };
}

/**
 * Records a new attempt and checks if the threshold is now exceeded.
 */
export function recordAttempt(
  actionKey: string,
  maxAttempts: number = 5,
  windowMs: number = 60000
): RateLimitResult {
  if (typeof window === 'undefined') {
    return { allowed: true, remainingAttempts: maxAttempts, retryAfterSeconds: 0 };
  }

  const storageKey = STORAGE_PREFIX + actionKey;
  const raw = localStorage.getItem(storageKey);
  const now = Date.now();

  let timestamps: number[] = [];
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        timestamps = parsed.filter((timestamp) => typeof timestamp === 'number' && now - timestamp < windowMs);
      }
    } catch {
      timestamps = [];
    }
  }

  timestamps.push(now);
  try {
    localStorage.setItem(storageKey, JSON.stringify(timestamps));
  } catch (error) {
    console.warn('Failed to save rate limit to localStorage', error);
  }

  return checkRateLimit(actionKey, maxAttempts, windowMs);
}

/**
 * Clears rate limiting for an action (e.g., upon successful authentication).
 */
export function resetRateLimit(actionKey: string): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(STORAGE_PREFIX + actionKey);
  } catch (error) {
    console.warn('Failed to clear rate limit', error);
  }
}
