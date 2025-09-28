import '../global.css';

// DEBUG: Log Supabase env variables at runtime
import { AppLayout } from '../components/AppLayout';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { AuthProvider } from '../helpers/useAuth';
import { SonnerToaster } from '../components/SonnerToaster';
import { useVisitorTracking } from '../helpers/useVisitorTracking';
import { initializeTheme } from '../helpers/themeMode';
import { ErrorBoundary } from '../components/ErrorBoundary';

// Component to handle visitor tracking
function VisitorTracker() {
  useVisitorTracking();
  return null;
}

export default function MyApp({ Component, pageProps }) {
  const [queryClient] = useState(() => new QueryClient());
  const router = useRouter();

  // Initialize theme on app load
  useEffect(() => {
    initializeTheme();
  }, []);

  // Only wrap with AppLayout if not on the landing page
  const isLanding = router.pathname === '/';

  return (
    <ErrorBoundary>
      <AuthProvider>
        <QueryClientProvider client={queryClient}>
          <VisitorTracker />
          {isLanding ? (
            <Component {...pageProps} />
          ) : (
            <AppLayout>
              <Component {...pageProps} />
            </AppLayout>
          )}
          <SonnerToaster />
        </QueryClientProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
} 