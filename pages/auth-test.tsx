import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';

export default function AuthTest() {
  const router = useRouter();
  const [logs, setLogs] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const addLog = (message: string) => {
    console.log(message);
    setLogs(prev => [...prev, `${new Date().toLocaleTimeString()}: ${message}`]);
  };

  const testGoogleAuth = async () => {
    setIsLoading(true);
    setLogs([]);
    
    try {
      addLog('🔄 Starting Google OAuth test...');
      
      // Import Supabase client
        const supabase = (await import('../utils/supabase/client')).default;
      
      addLog('📡 Supabase client loaded');
      
      // Test current session
      const { data: currentSession } = await supabase.auth.getSession();
      addLog(`👤 Current session: ${currentSession.session ? 'EXISTS' : 'NONE'}`);
      
      // Start Google OAuth
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
          queryParams: {
            access_type: 'offline',
            prompt: 'consent',
          }
        }
      });
      
      addLog(`🔗 OAuth result: ${error ? 'ERROR' : 'SUCCESS'}`);
      if (error) addLog(`❌ Error: ${error.message}`);
      if (data.url) addLog(`🌐 Redirect URL: ${data.url}`);
      
    } catch (err: any) {
      addLog(`❌ Exception: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const checkAuthStatus = async () => {
    try {
        const supabase = (await import('../utils/supabase/client')).default;
      
      const { data: session } = await supabase.auth.getSession();
      const { data: user } = await supabase.auth.getUser();
      
      addLog(`📊 Session exists: ${!!session.session}`);
      addLog(`👤 User exists: ${!!user.user}`);
      
      if (user.user) {
        addLog(`✅ User ID: ${user.user.id}`);
        addLog(`📧 Email: ${user.user.email}`);
      }
    } catch (err: any) {
      addLog(`❌ Auth check error: ${err.message}`);
    }
  };

  const clearSession = async () => {
    try {
        const supabase = (await import('../utils/supabase/client')).default;
      await supabase.auth.signOut();
      addLog('🚪 Session cleared');
    } catch (err: any) {
      addLog(`❌ Signout error: ${err.message}`);
    }
  };

  return (
    <div style={{ padding: '20px', fontFamily: 'monospace' }}>
      <h1>🔧 Authentication Test Page</h1>
      
      <div style={{ marginBottom: '20px' }}>
        <button 
          onClick={testGoogleAuth} 
          disabled={isLoading}
          style={{ 
            padding: '10px 20px', 
            marginRight: '10px',
            backgroundColor: '#4285f4',
            color: 'white',
            border: 'none',
            borderRadius: '5px',
            cursor: 'pointer'
          }}
        >
          {isLoading ? '⏳ Testing...' : '🔐 Test Google OAuth'}
        </button>
        
        <button 
          onClick={checkAuthStatus}
          style={{ 
            padding: '10px 20px', 
            marginRight: '10px',
            backgroundColor: '#28a745',
            color: 'white',
            border: 'none',
            borderRadius: '5px',
            cursor: 'pointer'
          }}
        >
          📊 Check Auth Status
        </button>
        
        <button 
          onClick={clearSession}
          style={{ 
            padding: '10px 20px', 
            marginRight: '10px',
            backgroundColor: '#dc3545',
            color: 'white',
            border: 'none',
            borderRadius: '5px',
            cursor: 'pointer'
          }}
        >
          🚪 Clear Session
        </button>
        
        <button 
          onClick={() => router.push('/feed')}
          style={{ 
            padding: '10px 20px',
            backgroundColor: '#6f42c1',
            color: 'white',
            border: 'none',
            borderRadius: '5px',
            cursor: 'pointer'
          }}
        >
          📱 Go to Feed
        </button>
      </div>
      
      <div style={{ 
        backgroundColor: '#f8f9fa',
        padding: '15px',
        borderRadius: '5px',
        border: '1px solid #dee2e6',
        minHeight: '200px',
        maxHeight: '400px',
        overflowY: 'auto'
      }}>
        <h3>📋 Logs:</h3>
        {logs.length === 0 ? (
          <p style={{ color: '#6c757d' }}>Click a button to start testing...</p>
        ) : (
          logs.map((log, index) => (
            <div key={index} style={{ marginBottom: '5px', fontSize: '14px' }}>
              {log}
            </div>
          ))
        )}
      </div>
      
      <div style={{ marginTop: '20px', fontSize: '14px', color: '#6c757d' }}>
        <p><strong>Instructions:</strong></p>
        <ol>
          <li>Click "Test Google OAuth" to start authentication</li>
          <li>Complete the Google login process</li>
          <li>Check the logs for any errors</li>
          <li>Use "Check Auth Status" to verify the session</li>
        </ol>
        
        <p><strong>Debug URLs:</strong></p>
        <ul>
          <li><a href="/api/auth-debug" target="_blank">/api/auth-debug</a> - Detailed auth diagnostics</li>
          <li><a href="/api/test-auth" target="_blank">/api/test-auth</a> - Session testing</li>
        </ul>
      </div>
    </div>
  );
}