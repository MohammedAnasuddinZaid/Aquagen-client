import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import type { ServerConfig } from './config.ts';
import type { EnquiryStore } from './db.ts';

const SCRYPT_KEYLEN = 64;
const TOKEN_TTL_MS = 8 * 60 * 60 * 1000;

export interface AdminTokenPayload {
  sub: 'aquagen-advisory-admin';
  mode: 'env' | 'claimed';
  iat: number;
  exp: number;
}

export function hashAdminPasscode(passcode: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(passcode, salt, SCRYPT_KEYLEN).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyScryptHash(passcode: string, storedHash: string): boolean {
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') {
    return false;
  }
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;

  try {
    const expectedBuf = Buffer.from(expectedHex, 'hex');
    const derivedBuf = crypto.scryptSync(passcode, salt, expectedBuf.length);
    if (derivedBuf.length !== expectedBuf.length) return false;
    return crypto.timingSafeEqual(derivedBuf, expectedBuf);
  } catch {
    return false;
  }
}

export function verifyConstantTimePasscode(inputPasscode: string, configuredPasscode: string): boolean {
  if (!configuredPasscode) return false;
  const inputDigest = crypto.createHash('sha256').update(inputPasscode).digest();
  const configuredDigest = crypto.createHash('sha256').update(configuredPasscode).digest();
  return crypto.timingSafeEqual(inputDigest, configuredDigest);
}

export function signAdminToken(sessionSecret: string, mode: 'env' | 'claimed', nowMs: number = Date.now()): string {
  const payload: AdminTokenPayload = {
    sub: 'aquagen-advisory-admin',
    mode,
    iat: nowMs,
    exp: nowMs + TOKEN_TTL_MS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sigB64 = crypto
    .createHmac('sha256', sessionSecret)
    .update(payloadB64)
    .digest('base64url');
  return `${payloadB64}.${sigB64}`;
}

export function verifyAdminToken(token: string, sessionSecret: string, nowMs: number = Date.now()): AdminTokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  try {
    const expectedSig = crypto
      .createHmac('sha256', sessionSecret)
      .update(payloadB64)
      .digest('base64url');

    const actualBuf = Buffer.from(sigB64, 'utf8');
    const expectedBuf = Buffer.from(expectedSig, 'utf8');
    if (actualBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(actualBuf, expectedBuf)) {
      return null;
    }

    const decoded = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as Partial<AdminTokenPayload>;
    if (
      decoded.sub !== 'aquagen-advisory-admin' ||
      (decoded.mode !== 'env' && decoded.mode !== 'claimed') ||
      typeof decoded.exp !== 'number' ||
      decoded.exp <= nowMs
    ) {
      return null;
    }

    return decoded as AdminTokenPayload;
  } catch {
    return null;
  }
}

export function getAdminAuthMode(config: ServerConfig, store: EnquiryStore): 'env' | 'claimed' | 'unclaimed' {
  if (config.adminPasscode.length > 0) {
    return 'env';
  }
  const claimedHash = store.getAdminCredentialHash();
  return claimedHash ? 'claimed' : 'unclaimed';
}

export function createRequireAdminAuth(config: ServerConfig, store: EnquiryStore) {
  return (req: Request, res: Response, next: NextFunction) => {
    const authHeader = req.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({
        success: false,
        message: 'Authentication required for advisory desk access.',
      });
      return;
    }

    const token = authHeader.slice('Bearer '.length).trim();
    const payload = verifyAdminToken(token, config.sessionSecret);
    if (!payload) {
      res.status(401).json({
        success: false,
        message: 'Session is invalid or expired. Please sign in again.',
      });
      return;
    }

    // If an environment ADMIN_PASSCODE is configured, enforce env mode tokens only
    const currentMode = getAdminAuthMode(config, store);
    if (currentMode === 'env' && payload.mode !== 'env') {
      res.status(401).json({
        success: false,
        message: 'Session invalidated by server configuration. Please sign in again.',
      });
      return;
    }

    res.locals.adminActor = `admin:${payload.mode}`;
    next();
  };
}
