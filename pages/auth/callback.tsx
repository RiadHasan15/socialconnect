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
        
        // Check for OAuth errors first
        const error = urlParams.get('error');
        const errorDescription = urlParams.get('error_description');
        const errorCode = urlParams.get('error_code');
        
        if (error || errorCode) {
          console.error('❌ OAuth error detected:', { error, errorDescription, errorCode });
          router.push(`/login?error=${encodeURIComponent(errorDescription || error || 'oauth_failed')}`);
          return;
        }
        
        // Check hash fragment for OAuth response (Supabase sometimes uses hash)
        const hashParams = new URLSearchParams(hashFragment.replace('#', ''));
        const hashError = hashParams.get('error');
        const hashErrorDescription = hashParams.get('error_description');
        
        if (hashError) {
          console.error('❌ OAuth error in hash:', { hashError, hashErrorDescription });
          router.push(`/login?error=${encodeURIComponent(hashErrorDescription || hashError || 'oauth_failed')}`);
          return;
        }
        
        // Handle OAuth callback - check for code parameter and exchange it
        const code = urlParams.get('code') || hashParams.get('code');
        
        console.log('🔑 OAuth callback detected, code:', code ? 'present' : 'missing');

        // Wait briefly for Supabase to process the OAuth callback
        // Increase wait time if no code is present (might need more time to process)
        await new Promise(resolve => setTimeout(resolve, code ? 500 : 1000));
        
        // Now try to get the session
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
        console.log('[AUTH CALLBACK DEBUG] getSession result:', { 
          hasSession: !!sessionData?.session,
          hasUser: !!sessionData?.session?.user,
          error: sessionError ? {
            message: sessionError.message,
            code: sessionError.code,
            status: sessionError.status
          } : null
        });

        if (sessionError) {
          console.error('❌ Auth callback error:', {
            message: sessionError.message,
            code: sessionError.code,
            status: sessionError.status,
            details: sessionError
          });
          router.push(`/login?error=${encodeURIComponent(sessionError.message || 'auth_failed')}`);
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
              let baseUsername = user.email?.split('@')[0] || 'user';
              if (user.user_metadata?.full_name) {
                baseUsername = user.user_metadata.full_name.toLowerCase().replace(/\s+/g, '').replace(/[^a-z0-9]/g, '');
              }
              
              // Ensure username is unique by checking and appending random suffix if needed
              let username = baseUsername;
              let attempts = 0;
              const maxAttempts = 10;
              
              while (attempts < maxAttempts) {
                const { data: existingUser } = await supabase
                  .from('profiles')
                  .select('id')
                  .eq('username', username)
                  .single();
                
                if (!existingUser) {
                  break; // Username is available
                }
                
                // Username taken, append random suffix
                username = `${baseUsername}${Math.floor(Math.random() * 10000)}`;
                attempts++;
              }
              
              console.log('📝 Final username:', username);
              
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
              
              // Create profile for new OAuth user with all required fields
              const newProfileData = {
                id: user.id,
                email: user.email || '',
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
                interests: [],
                joined_date: new Date().toISOString(),
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
              };
              
              console.log('📤 Attempting to insert profile:', { ...newProfileData, email: newProfileData.email.substring(0, 10) + '...' });
              
              const { data: insertedProfile, error: insertError } = await supabase
                .from('profiles')
                .insert([newProfileData])
                .select()
                .single();

              if (insertError) {
                console.error('❌ Error creating profile:', {
                  message: insertError.message,
                  code: insertError.code,
                  details: insertError.details,
                  hint: insertError.hint
                });
                
                // If it's a duplicate key error, profile might have been created in another tab/window
                if (insertError.code === '23505') {
                  console.log('⚠️ Profile may already exist (duplicate key), continuing...');
                } else {
                  // For other errors, try to continue but log the error
                  console.error('❌ Profile creation failed with non-duplicate error');
                }
              } else {
                console.log('✅ Profile created successfully for user:', user.id);
                
                // Also create wallet for the OAuth user
                try {
                  const { error: walletError } = await supabase
                    .from('wallets')
                    .insert([
                      {
                        user_id: user.id,
                        coin_balance: 0,
                        hold_balance: 0,
                        updated_at: new Date().toISOString()
                      }
                    ]);
                  
                  if (walletError) {
                    // Check if it's a duplicate key error (wallet already exists)
                    if (walletError.code === '23505') {
                      console.log('ℹ️ Wallet already exists for user:', user.id);
                    } else {
                      console.warn('⚠️ Failed to create wallet for OAuth user:', walletError);
                    }
                  } else {
                    console.log('✅ Wallet created for OAuth user:', user.id);
                  }
                } catch (walletError) {
                  console.warn('⚠️ Exception creating wallet for OAuth user:', walletError);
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
