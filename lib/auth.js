import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import crypto from 'crypto';

export const COOKIE = 'caft_admin';
const secret = () => new TextEncoder().encode(process.env.SESSION_SECRET);

export function checkPassword(input) {
  const a = crypto.createHash('sha256').update(String(input || '')).digest();
  const b = crypto.createHash('sha256').update(String(process.env.ADMIN_PASSWORD || '\0')).digest();
  return process.env.ADMIN_PASSWORD ? crypto.timingSafeEqual(a, b) : false;
}

export async function createAdminSession() {
  const token = await new SignJWT({ role: 'admin' })
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime('30d')
    .sign(secret());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function clearAdminSession() {
  (await cookies()).delete(COOKIE);
}

export async function isAdmin() {
  const t = (await cookies()).get(COOKIE)?.value;
  if (!t) return false;
  try {
    await jwtVerify(t, secret());
    return true;
  } catch {
    return false;
  }
}

// ใช้: const deny = await requireAdmin(); if (deny) return deny;
export async function requireAdmin() {
  if (await isAdmin()) return null;
  return Response.json({ error: 'unauthorized' }, { status: 401 });
}

// ตรวจ LINE ID token ของลูกค้า (ส่งมาใน Authorization: Bearer <idToken>)
export async function getLineUser(req) {
  if (process.env.ALLOW_DEV_AUTH === 'true' && req.headers.get('x-dev-user')) {
    return { id: req.headers.get('x-dev-user'), name: 'ลูกค้าทดสอบ' };
  }
  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!token) return null;
  const res = await fetch('https://api.line.me/oauth2/v2.1/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ id_token: token, client_id: process.env.LINE_LOGIN_CHANNEL_ID || '' }),
  });
  if (!res.ok) return null;
  const j = await res.json();
  return { id: j.sub, name: j.name || '' };
}
