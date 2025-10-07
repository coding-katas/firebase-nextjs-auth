'use client';

import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { LogIn, UserPlus, Home } from 'lucide-react';

export default function HomePage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (user && !loading) {
      router.push('/dashboard');
    }
  }, [user, loading, router]);

  // Show homepage immediately, only show loading if user is authenticated
  if (loading && user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto"></div>
          <p className="mt-4 text-gray-600">Redirecting to dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto text-center">
          <div className="mb-8">
            <Home className="h-16 w-16 mx-auto text-indigo-600 mb-4" />
            <h1 className="text-5xl font-bold text-gray-900 mb-4">
              Welcome to Next.js Firebase Starter
            </h1>
            <p className="text-xl text-gray-600 mb-8">
              A complete authentication solution with Firebase, Next.js, and Shadcn UI
            </p>
          </div>

          <div className="bg-white rounded-lg shadow-xl p-8 mb-8">
            <h2 className="text-2xl font-semibold mb-6">Features</h2>
            <div className="grid md:grid-cols-2 gap-6 text-left">
              <div className="p-4 border rounded-lg">
                <h3 className="font-semibold mb-2">🔐 Firebase Authentication</h3>
                <p className="text-sm text-gray-600">
                  Email/password and Google OAuth authentication
                </p>
              </div>
              <div className="p-4 border rounded-lg">
                <h3 className="font-semibold mb-2">🎨 Shadcn UI Components</h3>
                <p className="text-sm text-gray-600">
                  Beautiful, accessible components built with Radix UI
                </p>
              </div>
              <div className="p-4 border rounded-lg">
                <h3 className="font-semibold mb-2">🔥 Firestore Database</h3>
                <p className="text-sm text-gray-600">
                  Real-time NoSQL database for user data
                </p>
              </div>
              <div className="p-4 border rounded-lg">
                <h3 className="font-semibold mb-2">⚡ Next.js 15</h3>
                <p className="text-sm text-gray-600">
                  App Router, Server Components, and TypeScript
                </p>
              </div>
            </div>
          </div>

          <div className="flex gap-4 justify-center">
            <Link href="/signin">
              <Button size="lg" className="gap-2">
                <LogIn className="h-5 w-5" />
                Sign In
              </Button>
            </Link>
            <Link href="/signup">
              <Button size="lg" variant="outline" className="gap-2">
                <UserPlus className="h-5 w-5" />
                Sign Up
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
