export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

interface AttemptRecord {
  count: number;
  firstAttemptAt: number;
  lockedUntil: number;
}

const attemptStore = new Map<string, AttemptRecord>();

const MAX_ATTEMPTS = 5;
const WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const LOCKOUT_MS = 5 * 60 * 1000; // 5 minutes

export function checkRateLimit(key: string): RateLimitResult {
  const now = Date.now();
  const existing = attemptStore.get(key);

  if (!existing) {
    return { allowed: true, remaining: MAX_ATTEMPTS, retryAfterSeconds: 0 };
  }

  if (existing.lockedUntil > now) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.ceil((existing.lockedUntil - now) / 1000),
    };
  }

  if (now - existing.firstAttemptAt > WINDOW_MS) {
    attemptStore.delete(key);
    return { allowed: true, remaining: MAX_ATTEMPTS, retryAfterSeconds: 0 };
  }

  return {
    allowed: true,
    remaining: Math.max(0, MAX_ATTEMPTS - existing.count),
    retryAfterSeconds: 0,
  };
}

export function recordFailedAttempt(key: string): RateLimitResult {
  const now = Date.now();
  const existing = attemptStore.get(key);

  if (!existing || now - existing.firstAttemptAt > WINDOW_MS) {
    attemptStore.set(key, {
      count: 1,
      firstAttemptAt: now,
      lockedUntil: 0,
    });
    return {
      allowed: true,
      remaining: MAX_ATTEMPTS - 1,
      retryAfterSeconds: 0,
    };
  }

  const nextCount = existing.count + 1;
  const lockedUntil = nextCount >= MAX_ATTEMPTS ? now + LOCKOUT_MS : 0;

  attemptStore.set(key, {
    count: nextCount,
    firstAttemptAt: existing.firstAttemptAt,
    lockedUntil,
  });

  return {
    allowed: lockedUntil === 0,
    remaining: Math.max(0, MAX_ATTEMPTS - nextCount),
    retryAfterSeconds: lockedUntil ? Math.ceil(LOCKOUT_MS / 1000) : 0,
  };
}

export function clearRateLimit(key: string): void {
  attemptStore.delete(key);
}
