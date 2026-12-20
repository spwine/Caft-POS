import { NextResponse } from 'next/server';
import { jwtVerify } from 'jose';

// ป้องกันหน้า /admin/* (API ฝั่ง admin เช็คสิทธิ์เองด้วย requireAdmin)
export async function middleware(req) {
  const { pathname } = req.nextUrl;
  if (pathname === '/admin/login') return NextResponse.next();
  const token = req.cookies.get('caft_admin')?.value;
  try {
    await jwtVerify(token, new TextEncoder().encode(process.env.SESSION_SECRET));
    return NextResponse.next();
  } catch {
    const url = req.nextUrl.clone();
    url.pathname = '/admin/login';
    return NextResponse.redirect(url);
  }
}

export const config = { matcher: ['/admin/:path*'] };
