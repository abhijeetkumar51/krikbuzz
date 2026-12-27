export function createChatRateLimiter({ limit = 5, windowMs = 10_000, now = () => Date.now() } = {}) {
  const attempts = new Map();
  function consume(userId) {
    const current = now();
    const recent = (attempts.get(userId) || []).filter((time) => current - time < windowMs);
    if (recent.length >= limit) {
      const retryAfterMs = windowMs - (current - recent[0]);
      attempts.set(userId, recent);
      return { allowed: false, retryAfterMs };
    }
    recent.push(current);
    attempts.set(userId, recent);
    return { allowed: true, retryAfterMs: 0 };
  }
  function clear(userId) { attempts.delete(userId); }
  return { consume, clear };
}

export const chatRateLimiter = createChatRateLimiter();
