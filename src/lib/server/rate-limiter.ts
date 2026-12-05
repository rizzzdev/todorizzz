/**
 * Rate Limiter Sliding Window Bebas Memory Leak (Auto-Purged & Redis Compatible)
 */

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  retryAfterSeconds: number;
}

export class SlidingWindowRateLimiter {
  private readonly hits = new Map<string, number[]>();
  private readonly maxCapacity: number;
  private cleanupTimer: ReturnType<typeof setInterval> | null = null;

  constructor(
    private readonly maxRequests: number = 10,
    private readonly windowMs: number = 60_000,
    maxCapacity: number = 5_000
  ) {
    this.maxCapacity = maxCapacity;

    // Periodic sweep to prevent unbounded memory retention
    if (typeof setInterval !== 'undefined') {
      this.cleanupTimer = setInterval(() => {
        this.cleanup();
      }, 30_000);

      // Don't prevent process exit
      if (this.cleanupTimer && typeof this.cleanupTimer === 'object' && 'unref' in this.cleanupTimer) {
        (this.cleanupTimer as { unref: () => void }).unref();
      }
    }
  }

  /**
   * Consume a rate limit slot for a key (e.g., client IP or username)
   */
  public consume(key: string): RateLimitResult {
    const now = Date.now();
    const windowStart = now - this.windowMs;

    // Enforce capacity ceiling
    if (this.hits.size >= this.maxCapacity && !this.hits.has(key)) {
      this.cleanup();
      if (this.hits.size >= this.maxCapacity) {
        // Drop oldest entries if still at max
        const oldestKey = this.hits.keys().next().value;
        if (oldestKey) this.hits.delete(oldestKey);
      }
    }

    const timestamps = this.hits.get(key) || [];
    // Keep only timestamps within current window
    const validTimestamps = timestamps.filter((timestamp) => timestamp > windowStart);

    if (validTimestamps.length >= this.maxRequests) {
      const oldestValid = validTimestamps[0];
      const retryAfterSeconds = Math.ceil((oldestValid + this.windowMs - now) / 1000);
      this.hits.set(key, validTimestamps);
      return {
        allowed: false,
        limit: this.maxRequests,
        remaining: 0,
        retryAfterSeconds: Math.max(1, retryAfterSeconds)
      };
    }

    validTimestamps.push(now);
    this.hits.set(key, validTimestamps);

    return {
      allowed: true,
      limit: this.maxRequests,
      remaining: this.maxRequests - validTimestamps.length,
      retryAfterSeconds: 0
    };
  }

  /**
   * Purges all expired keys from memory. Returns number of purged keys.
   */
  public cleanup(): number {
    const now = Date.now();
    const windowStart = now - this.windowMs;
    let purged = 0;

    for (const [key, timestamps] of this.hits.entries()) {
      const active = timestamps.filter((timestamp) => timestamp > windowStart);
      if (active.length === 0) {
        this.hits.delete(key);
        purged++;
      } else {
        this.hits.set(key, active);
      }
    }

    return purged;
  }

  public reset(key?: string): void {
    if (key) {
      this.hits.delete(key);
    } else {
      this.hits.clear();
    }
  }

  public getActiveKeyCount(): number {
    return this.hits.size;
  }

  public destroy(): void {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer);
      this.cleanupTimer = null;
    }
    this.hits.clear();
  }
}

// Global instances for auth endpoints and API endpoints
export const authRateLimiter = new SlidingWindowRateLimiter(5, 60_000); // 5 attempts per min
export const apiRateLimiter = new SlidingWindowRateLimiter(120, 60_000); // 120 req per min
