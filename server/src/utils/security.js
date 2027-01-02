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
 * Per-user salted scrypt password hashing (never stores plaintext user passwords).
 */
export function hashPassword(password) {
  const pw = String(password || '');
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(pw, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  if (!password || !storedHash || typeof storedHash !== 'string') return false;
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(String(password), salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

/**
 * Accepts either an email address or a mobile number and normalizes it consistently.
 * - Mobile numbers with country code / leading 0 (e.g. +91 98765-43210, 09876543210)
 *   canonicalize to the same 10-digit number so duplicates are strictly blocked!
 * - Emails are lowercased/trimmed; Gmail dots & +aliases canonicalize to prevent dupes.
 */
export function normalizeContactIdentifier(raw) {
  const text = String(raw || '').trim();
  if (!text) return null;
  if (text.includes('@')) {
    const email = text.toLowerCase();
    const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    if (!ok) return null;
    const [localPart, domain] = email.split('@');
    let canonical = email;
    if (domain === 'gmail.com' || domain === 'googlemail.com') {
      const stripped = localPart.split('+')[0].replace(/\./g, '');
      canonical = `${stripped}@gmail.com`;
    }
    return { identifier: email, canonicalKey: `email:${canonical}`, contactType: 'email' };
  }
  const digits = text.replace(/\D/g, '');
  if (digits.length >= 10 && digits.length <= 15) {
    const last10 = digits.slice(-10);
    return { identifier: last10, canonicalKey: `mobile:${last10}`, contactType: 'mobile' };
  }
  return null;
}

export function generateTempPassword() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(8);
  let out = 'TMP-';
  for (let i = 0; i < 6; i++) out += alphabet[bytes[i] % alphabet.length];
  return out;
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

/**
 * Deterministic, permanent 6-character Friend Code derived from a profile ID.
 * Uses unambiguous alphabet (no 0/O/1/I) so players can share it easily.
 */
export function deriveFriendCode(profileId) {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const digest = crypto.createHash('sha256').update(`arko_friend_code_v1::${String(profileId || '')}`, 'utf8').digest();
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += alphabet[digest[i] % alphabet.length];
  }
  return code;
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
