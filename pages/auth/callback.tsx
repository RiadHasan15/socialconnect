import { useEffect } from 'react';
import { useRouter } from 'next/router';
import supabase from '../../utils/supabase/client';
import AutomatedQuestService from '../../helpers/automatedQuestService';

export default function AuthCallback() {
  const router = useRouter();

  useEffect(() => {
    let processed = false; // Prevent double execution in StrictMode
    
    const handleAuthCallback = async () => {
      if (processed) return;
      processed = true;
      try {
        console.log('🔄 Auth callback started');
        console.log('📍 Current URL:', window.location.href);
        console.log('🌍 Origin:', window.location.origin);
        console.log('🔍 URL params:', router.query);
        console.log('🔍 URL search params:', window.location.search);
        console.log('🔍 URL hash:', window.location.hash);
        
        // Handle OAuth code exchange if present
        const hashFragment = window.location.hash;
        const urlParams = new URLSearchParams(window.location.search);
        
        console.log('📋 Hash fragment:', hashFragment);
        console.log('📋 URL params:', Object.fromEntries(urlParams));
        
        // Handle OAuth callback - check for code parameter and exchange it
        const code = urlParams.get('code');
        
        console.log('🔑 OAuth callback detected, code:', code);

        // Wait briefly for Supabase to process the OAuth callback
        await new Promise(resolve => setTimeout(resolve, 500));
        
        // Now try to get the session
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
        console.log('[AUTH CALLBACK DEBUG] getSession result:', { sessionData, sessionError });

        if (sessionError) {
          console.error('❌ Auth callback error:', sessionError);
          router.push('/login?error=auth_failed');
          return;
        }

        const user = sessionData?.session?.user;
        if (user) {
          console.log('✅ User session found:', {
            id: user.id,
            email: user.email,
            provider: user.app_metadata?.provider,
            full_name: user.user_metadata?.full_name
          });
          
          // Check if profile exists and create if needed (for OAuth users)
          try {
            console.log('🔍 Checking for existing profile...');
            const { data: profileData, error: profileError } = await supabase
              .from('profiles')
              .select('id')
              .eq('id', user.id)
              .single();

            console.log('📊 Profile check result:', { profileData, profileError });

            const profileNotFound = profileError && (
              profileError.code === 'PGRST116' || 
              profileError.message?.toLowerCase().includes('row not found')
            );

            if (!profileData && profileNotFound) {
              console.log('🆕 Creating profile for OAuth user:', user.id);
              
              // Generate username from email or full name
              let username = user.email?.split('@')[0] || 'user';
              if (user.user_metadata?.full_name) {
                username = user.user_metadata.full_name.toLowerCase().replace(/\s+/g, '').replace(/[^a-z0-9]/g, '');
              }
              
              console.log('📝 Generated username:', username);
              
              // Check for pending profile data from registration
              let pendingData: any = {};
              try {
                const pending = localStorage.getItem('pendingProfile');
                if (pending) {
                  pendingData = JSON.parse(pending);
                  localStorage.removeItem('pendingProfile');
                  console.log('📋 Found pending profile data:', pendingData);
                }
              } catch (e) {
                console.warn('Failed to parse pendingProfile from localStorage:', e);
              }
              
              // Create profile for new OAuth user
              const { error: insertError } = await (supabase as any).from('profiles').insert([
                {
                  id: user.id,
                  email: user.email,
                  username: username,
                  display_name: pendingData.display_name || user.user_metadata?.full_name || user.email?.split('@')[0] || 'User',
                  plan: 'free',
                  avatar_url: user.user_metadata?.avatar_url || null,
                  bio: null,
                  location: null,
                  social_links: {},
                  is_creator: false,
                  monthly_subscription_price: null,
                  subscription_revenue: 0,
                  coin_balance: 0,
                  is_admin: false,
                  creator_mode_status: 'off',
                  profession: pendingData.profession || [],
                  is_18_content_creator: pendingData.is_18_content_creator || null,
                  created_at: new Date().toISOString()
                }
              ]);

              if (insertError) {
                console.error('❌ Error creating profile:', insertError);
                // Continue anyway, the profile might already exist due to race condition
              } else {
                console.log('✅ Profile created successfully for user:', user.id);
                
                // Also create wallet for the OAuth user
                try {
                  await (supabase as any).from('wallets').insert([
                    {
                      user_id: user.id,
                      coin_balance: 0,
                      hold_balance: 0,
                      updated_at: new Date().toISOString()
                    }
                  ]);
                  console.log('✅ Wallet created for OAuth user:', user.id);
                } catch (walletError) {
                  console.warn('⚠️ Failed to create wallet for OAuth user (may already exist):', walletError);
                  // Don't fail the OAuth flow if wallet creation fails
                }
              }
            } else {
              console.log('👤 Profile already exists for user:', user.id);
            }
          } catch (profileCheckError) {
            console.error('❌ Error checking/creating profile:', profileCheckError);
            // Continue anyway
          }

          // Successful authentication - check for login quests
          console.log('🚀 Authentication successful! Checking for daily login quest...');
          try {
            await AutomatedQuestService.processLoginQuest(user.id);
          } catch (questError) {
            console.error('Quest processing error (non-blocking):', questError);
          }
          
          console.log('🚀 Redirecting to /feed...');
          router.push('/feed');
        } else {
          console.log('❌ No session found - redirecting to login');
          // No session found - redirect to login
          router.push('/login');
        }
      } catch (err) {
        console.error('❌ Auth callback exception:', err);
        router.push('/login?error=auth_failed');
      }
    };

    handleAuthCallback();
    
    // Fallback timeout in case authentication takes too long
    const fallbackTimeout = setTimeout(() => {
      console.log('⏰ Auth callback timeout - redirecting to feed');
      window.location.href = '/feed';
    }, 10000); // 10 second timeout
    
    return () => clearTimeout(fallbackTimeout);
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
