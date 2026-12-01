class RateLimiter {
  constructor(options = {}) {
    this.attempts = new Map();
    this.limit = options.limit || 5; // Default: 5 attempts
    this.timeWindow = options.timeWindow || 60 * 1000; // Default: 1 minute
    this.lockoutDuration = options.lockoutDuration || 5 * 60 * 1000; // Default: 5 minutes
  }

  check(key) {
    const now = Date.now();
    const entry = this.attempts.get(key) || { count: 0, lastAttempt: 0, lockedUntil: 0 };

    // Check if currently locked out
    if (entry.lockedUntil > now) {
      return {
        allowed: false,
        remaining: 0,
        retryAfter: Math.ceil((entry.lockedUntil - now) / 1000),
        locked: true
      };
    }

    // Reset count if time window has passed
    if (now - entry.lastAttempt > this.timeWindow) {
      entry.count = 0;
    }

    // Check if limit exceeded
    if (entry.count >= this.limit) {
      entry.lockedUntil = now + this.lockoutDuration;
      this.attempts.set(key, entry);
      
      return {
        allowed: false,
        remaining: 0,
        retryAfter: Math.ceil(this.lockoutDuration / 1000),
        locked: true
      };
    }

    // Increment attempt count
    entry.count += 1;
    entry.lastAttempt = now;
    this.attempts.set(key, entry);

    return {
      allowed: true,
      remaining: this.limit - entry.count,
      retryAfter: 0,
      locked: false
    };
  }

  reset(key) {
    this.attempts.delete(key);
  }
}

// Singleton instance
const rateLimiter = new RateLimiter();

export default RateLimiter;