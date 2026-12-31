import crypto from 'crypto';

/**
 * Timing-safe comparison for secret redemption codes.
 * Uses SHA-256 with a server-only salt so plaintext never sits in comparisons or logs.
 */
export function hashCodeWithSalt(code, salt) {
  const normalized = String(code || '').trim().toUpperCase();
  return crypto.createHash('sha256').update(`${salt}${normalized}`, 'utf8').digest('hex');
}

export function verifySecretCode(inputCode, expectedHashHex, salt) {
  if (!inputCode || typeof inputCode !== 'string') return false;
  const candidateHex = hashCodeWithSalt(inputCode, salt);
  const a = Buffer.from(candidateHex, 'hex');
  const b = Buffer.from(expectedHashHex, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Generates an easy-to-share, unambiguous 6-character room code.
 */
export function generateRoomCode(existingCodes = new Set()) {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 50; attempt++) {
    let code = '';
    const randomBytes = crypto.randomBytes(6);
    for (let i = 0; i < 6; i++) {
      code += alphabet[randomBytes[i] % alphabet.length];
    }
    if (!existingCodes.has(code)) return code;
  }
  return crypto.randomBytes(3).toString('hex').toUpperCase();
}

export function generateId(prefix = 'id') {
  return `${prefix}_${crypto.randomBytes(8).toString('hex')}`;
}

export function sanitizeName(name, fallback = 'Player') {
  if (typeof name !== 'string') return fallback;
  const cleaned = name.replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 22);
  return cleaned || fallback;
}

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, Number(value) || 0));
}

/**
 * Simple in-memory sliding-window rate limiter (used for secret code redemption & room creation).
 */
export class RateLimiter {
  constructor(maxRequests = 8, windowMs = 60_000) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
    this.buckets = new Map();
  }

  check(key) {
    const now = Date.now();
    const list = (this.buckets.get(key) || []).filter((ts) => now - ts < this.windowMs);
    if (list.length >= this.maxRequests) {
      this.buckets.set(key, list);
      return { allowed: false, retryAfterMs: this.windowMs - (now - list[0]) };
    }
    list.push(now);
    this.buckets.set(key, list);
    return { allowed: true, retryAfterMs: 0 };
  }
}
