export default class RateLimiter {
  constructor(options = {}) {
    this.maxAttempts = options.maxAttempts || 5;
    this.timeWindow = options.timeWindow || 300000; // 5 minutes
    this.lockoutDuration = options.lockoutDuration || 300000; // 5 minutes
    this.attempts = new Map();
  }

  checkLimit(identifier) {
    const now = Date.now();
    const entry = this.attempts.get(identifier) || { count: 0, lastAttempt: 0, lockedUntil: 0 };

    // Check if locked
    if (entry.lockedUntil > now) {
      return true;
    }

    // Reset count if time window has passed
    if (now - entry.lastAttempt > this.timeWindow) {
      entry.count = 0;
    }

    entry.count++;
    entry.lastAttempt = now;

    // Check if should be locked
    if (entry.count >= this.maxAttempts) {
      entry.lockedUntil = now + this.lockoutDuration;
      this.attempts.set(identifier, entry);
      return true;
    }

    this.attempts.set(identifier, entry);
    return false;
  }

  getAttemptsLeft(identifier) {
    const entry = this.attempts.get(identifier);
    if (!entry) return this.maxAttempts;
    return Math.max(0, this.maxAttempts - entry.count);
  }

  resetLimit(identifier) {
    this.attempts.delete(identifier);
  }
}