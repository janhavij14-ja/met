import crypto from 'crypto';

const LEGACY_SALT = 'medislot_ist_2026_salt';

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 32).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  if (!storedHash) return false;
  if (storedHash.includes(':')) {
    const [salt, expectedHex] = storedHash.split(':');
    if (!salt || !expectedHex) return false;
    const derived = crypto.scryptSync(password, salt, 32);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  }
  // Legacy static-salt hash compatibility for pre-seeded users
  const legacyDerived = crypto.scryptSync(password, LEGACY_SALT, 32).toString('hex');
  const a = Buffer.from(legacyDerived, 'hex');
  const b = Buffer.from(storedHash, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export interface TokenPayload {
  sub: string;
  jti: string;
  exp: number;
}

function base64UrlEncode(input: Buffer | string): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64UrlDecode(input: string): string {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  return Buffer.from(padded, 'base64').toString('utf8');
}

export function signAuthToken(userId: string, ttlMs: number, secret: string): string {
  const payload: TokenPayload = {
    sub: userId,
    jti: crypto.randomUUID(),
    exp: Date.now() + ttlMs,
  };
  const encoded = base64UrlEncode(JSON.stringify(payload));
  const sig = base64UrlEncode(
    crypto.createHmac('sha256', secret).update(encoded).digest()
  );
  return `${encoded}.${sig}`;
}

export function verifyAuthToken(
  token: string,
  secret: string
): { valid: true; payload: TokenPayload } | { valid: false; reason: 'invalid' | 'expired' } {
  const parts = token.split('.');
  if (parts.length !== 2) return { valid: false, reason: 'invalid' };
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return { valid: false, reason: 'invalid' };

  const expectedSig = base64UrlEncode(
    crypto.createHmac('sha256', secret).update(encoded).digest()
  );
  const a = Buffer.from(providedSig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { valid: false, reason: 'invalid' };
  }

  try {
    const payload = JSON.parse(base64UrlDecode(encoded)) as TokenPayload;
    if (!payload.sub || !payload.jti || typeof payload.exp !== 'number') {
      return { valid: false, reason: 'invalid' };
    }
    if (payload.exp <= Date.now()) {
      return { valid: false, reason: 'expired' };
    }
    return { valid: true, payload };
  } catch {
    return { valid: false, reason: 'invalid' };
  }
}
