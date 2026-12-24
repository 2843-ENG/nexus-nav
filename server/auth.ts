import crypto from 'crypto';
import type { Request, Response } from 'express';

export const PASSWORD_SALT = 'nexus_salt_v1';
const TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 天
const DEFAULT_DEV_SECRET = 'nexus_mysql_nav_dev_secret_change_me_in_production';

export function getAuthSecret(): string {
  return process.env.AUTH_SECRET || DEFAULT_DEV_SECRET;
}

export function isUsingDefaultSecret(): boolean {
  return !process.env.AUTH_SECRET;
}

/** 与 Cloudflare 版本保持一致的密码散列：sha256("nexus_salt_v1:<password>")，老数据可无缝迁移 */
export function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(`${PASSWORD_SALT}:${password}`).digest('hex');
}

/** 常量时间字符串比较，避免时序侧信道 */
export function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/** 生成 HMAC 签名 Token：`<timestamp>.<random>.<hmacSha256(secret, timestamp:random)>` */
export function generateToken(): string {
  const timestamp = Date.now();
  const random = crypto.randomBytes(16).toString('hex');
  const signature = crypto
    .createHmac('sha256', getAuthSecret())
    .update(`${timestamp}:${random}`)
    .digest('hex');
  return `${timestamp}.${random}.${signature}`;
}

export function verifyToken(token: string | undefined | null): boolean {
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  const [timestampStr, random, signature] = parts;
  const timestamp = Number(timestampStr);
  if (!Number.isFinite(timestamp)) return false;
  const age = Date.now() - timestamp;
  if (age < -5 * 60 * 1000 || age > TOKEN_TTL_MS) return false;

  const expected = crypto
    .createHmac('sha256', getAuthSecret())
    .update(`${timestamp}:${random}`)
    .digest('hex');
  return safeEqual(signature, expected);
}

export function parseCookies(req: Request): Record<string, string> {
  const list: Record<string, string> = {};
  const cookieHeader = req.headers.cookie;
  if (!cookieHeader) return list;
  cookieHeader.split(';').forEach((cookie) => {
    const parts = cookie.split('=');
    const name = parts[0]?.trim();
    if (!name) return;
    const value = parts.slice(1).join('=').trim();
    try {
      list[name] = decodeURIComponent(value);
    } catch {
      list[name] = value;
    }
  });
  return list;
}

/** 依次从 Authorization Bearer、x-auth-token、Cookie、query.token 中提取 Token */
export function extractToken(req: Request): string | undefined {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim() || undefined;
  }
  const tokenHeader = req.headers['x-auth-token'];
  if (typeof tokenHeader === 'string' && tokenHeader.trim()) {
    return tokenHeader.trim();
  }
  const cookies = parseCookies(req);
  if (cookies['auth_token']) {
    return cookies['auth_token'].trim() || undefined;
  }
  const tokenQuery = req.query?.token;
  if (typeof tokenQuery === 'string' && tokenQuery.trim()) {
    return tokenQuery.trim();
  }
  return undefined;
}

function cookieFlags(maxAgeSeconds: number): string {
  const parts = ['Path=/', `Max-Age=${maxAgeSeconds}`, 'SameSite=Lax'];
  if (process.env.COOKIE_SECURE === 'true') parts.push('Secure');
  return parts.join('; ');
}

export function setAuthCookie(res: Response, token: string, maxAgeDays = 30): void {
  const maxAgeSeconds = Math.max(1, maxAgeDays) * 24 * 60 * 60;
  res.setHeader('Set-Cookie', [
    `auth_token=${encodeURIComponent(token)}; ${cookieFlags(maxAgeSeconds)}`,
  ]);
}

export function clearAuthCookie(res: Response): void {
  res.setHeader('Set-Cookie', [
    `auth_token=; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax${
      process.env.COOKIE_SECURE === 'true' ? '; Secure' : ''
    }`,
  ]);
}
