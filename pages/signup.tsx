"use client";

import { useEffect } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';

export default function SignupPage() {
  const router = useRouter();
  const { ref } = router.query;

  useEffect(() => {
    // Redirect to register page with referral code if present
    if (ref) {
      router.replace(`/register?ref=${ref}`);
    } else {
      router.replace('/register');
    }
  }, [ref, router]);

  return (
    <>
      <Head>
        <title>Sign Up - Tip</title>
        <meta name="description" content="Join Tip and start connecting with creators" />
      </Head>
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '100vh',
        flexDirection: 'column',
        gap: '1rem'
      }}>
        <div style={{ 
          width: '40px', 
          height: '40px', 
          border: '3px solid #f3f3f3',
          borderTop: '3px solid #e91e63',
          borderRadius: '50%',
          animation: 'spin 1s linear infinite'
        }}></div>
        <p>Redirecting to registration...</p>
        <style jsx>{`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    </>
  );
}
