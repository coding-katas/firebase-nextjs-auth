import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  // This is a simplified middleware. For full Firebase Auth protection,
  // you'll need to verify the Firebase token on the server side.
  // For now, we'll just pass through all requests.
  
  const protectedRoutes = ['/dashboard', '/profile'];
  const authRoutes = ['/signin', '/signup'];
  const { pathname } = request.nextUrl;

  // Check if user has a session cookie (you'll need to set this after sign in)
  const hasSession = request.cookies.has('session');

  // Redirect authenticated users away from auth pages
  if (hasSession && authRoutes.some(route => pathname.startsWith(route))) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  // Redirect unauthenticated users to signin
  if (!hasSession && protectedRoutes.some(route => pathname.startsWith(route))) {
    return NextResponse.redirect(new URL('/signin', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/dashboard/:path*', '/profile/:path*', '/signin', '/signup'],
};
