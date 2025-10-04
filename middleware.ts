import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  // Temporarily disabled middleware for client-side Firebase Auth
  // This middleware was causing redirect loops because:
  // 1. It expects server-side session cookies which Firebase client-side auth doesn't provide
  // 2. Client-side auth state is handled by React components, not middleware

  // For production, you would:
  // 1. Use Firebase Admin SDK to verify tokens server-side
  // 2. Set proper session cookies after authentication
  // 3. Use this middleware to protect routes server-side

  console.log('🔍 Middleware: Allowing all requests (client-side auth)');
  return NextResponse.next();
}

export const config = {
  // Temporarily disable middleware by matching no routes
  matcher: [],

  // To re-enable, use:
  // matcher: ['/dashboard/:path*', '/profile/:path*', '/signin', '/signup'],
};
