import '../global.css';
import { AppLayout } from '../components/AppLayout';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { useRouter } from 'next/router';
import { AuthProvider } from '../helpers/useAuth';
import { SonnerToaster } from '../components/SonnerToaster';

export default function MyApp({ Component, pageProps }) {
  const [queryClient] = useState(() => new QueryClient());
  const router = useRouter();

  // Only wrap with AppLayout if not on the landing page
  const isLanding = router.pathname === '/';

  return (
    <AuthProvider>
      <QueryClientProvider client={queryClient}>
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
  );
} 