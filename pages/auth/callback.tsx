import { useEffect } from 'react';
import { useRouter } from 'next/router';
import { supabase } from '../../helpers/_publicConfigs';

export default function AuthCallback() {
  const router = useRouter();

  useEffect(() => {
    const handleAuthCallback = async () => {
      try {
        const { data, error } = await supabase.auth.getSession();
        
        if (error) {
          console.error('Auth callback error:', error);
          router.push('/login?error=auth_failed');
          return;
        }

        if (data?.session) {
          // Successful authentication - redirect to feed or intended page
          const redirectTo = router.query.redirectTo as string || '/feed';
          router.push(redirectTo);
        } else {
          // No session found - redirect to login
          router.push('/login');
        }
      } catch (err) {
        console.error('Auth callback exception:', err);
        router.push('/login?error=auth_failed');
      }
    };

    handleAuthCallback();
  }, [router]);

  return (
    <div style={{
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      height: '100vh',
      flexDirection: 'column'
    }}>
      <div>Processing authentication...</div>
      <div style={{ marginTop: '1rem', fontSize: '0.9rem', color: '#666' }}>
        Please wait while we complete your sign in.
      </div>
    </div>
  );
}
