"use client";

import React, { useEffect } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '../helpers/useAuth';
import { Loader2, Lock } from 'lucide-react';

interface AuthGuardProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
  redirectTo?: string;
  requireAuth?: boolean;
}

export const AuthGuard: React.FC<AuthGuardProps> = ({
  children,
  fallback,
  redirectTo = '/login',
  requireAuth = true
}) => {
  const router = useRouter();
  const auth = useAuth();
  const { user, isLoading, isAuthReady } = auth || {};

  useEffect(() => {
    if (!isAuthReady) return; // Wait for auth to be ready

    if (requireAuth && !user) {
      // User is not authenticated and auth is required
      router.push(redirectTo);
    }
  }, [isAuthReady, user, requireAuth, router, redirectTo]);

  // Show loading while auth is being determined
  if (!isAuthReady || isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="flex flex-col items-center space-y-4">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  // If auth is required but user is not logged in, show fallback or redirect
  if (requireAuth && !user) {
    if (fallback) {
      return <>{fallback}</>;
    }
    
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="flex flex-col items-center space-y-4 text-center">
          <Lock className="h-12 w-12 text-gray-400" />
          <h1 className="text-2xl font-bold text-gray-900">Access Denied</h1>
          <p className="text-gray-600 max-w-md">
            You need to be logged in to access this page.
          </p>
          <button
            onClick={() => router.push('/login')}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  // User is authenticated or auth is not required
  return <>{children}</>;
};

export default AuthGuard;
