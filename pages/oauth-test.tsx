import { useState } from 'react';
import supabase from '../utils/supabase/client';

export default function OAuthTest() {
  const [logs, setLogs] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const addLog = (message: string) => {
    console.log(message);
    setLogs(prev => [...prev, `${new Date().toLocaleTimeString()}: ${message}`]);
  };

  const testGoogleOAuth = async () => {
    setIsLoading(true);
    addLog('🔄 Starting Google OAuth test...');
    
    try {
      addLog('📍 Current URL: ' + window.location.href);
      addLog('📍 Origin: ' + window.location.origin);
      
      // Check current session first
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      addLog(`🔍 Current session check - Error: ${sessionError?.message || 'none'}, User: ${sessionData?.session?.user?.email || 'none'}`);
      
      // Try to initiate Google OAuth
      addLog('🚀 Initiating Google OAuth...');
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
      
      if (error) {
        addLog(`❌ OAuth initiation error: ${error.message}`);
      } else {
        addLog(`✅ OAuth initiated successfully`);
        addLog(`📊 OAuth data: ${JSON.stringify(data)}`);
      }
    } catch (err) {
      addLog(`❌ OAuth test exception: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const checkSupabaseConfig = async () => {
    addLog('🔧 Checking Supabase configuration...');
    
    try {
      // Test basic Supabase connection
      const { data, error } = await supabase.from('profiles').select('count').limit(1);
      
      if (error) {
        addLog(`❌ Supabase connection error: ${error.message}`);
      } else {
        addLog(`✅ Supabase connection working`);
      }
      
      // Check environment variables
      addLog(`🔧 NEXT_PUBLIC_SUPABASE_URL: ${process.env.NEXT_PUBLIC_SUPABASE_URL ? 'Set' : 'Missing'}`);
      addLog(`🔧 NEXT_PUBLIC_SUPABASE_ANON_KEY: ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ? 'Set' : 'Missing'}`);
      
    } catch (err) {
      addLog(`❌ Config check exception: ${err.message}`);
    }
  };

  const clearLogs = () => {
    setLogs([]);
  };

  return (
    <div style={{ padding: '2rem', fontFamily: 'monospace' }}>
      <h1>🧪 OAuth Test Page</h1>
      
      <div style={{ marginBottom: '2rem' }}>
        <button 
          onClick={testGoogleOAuth} 
          disabled={isLoading}
          style={{
            padding: '0.5rem 1rem',
            marginRight: '1rem',
            backgroundColor: '#4285f4',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: isLoading ? 'not-allowed' : 'pointer'
          }}
        >
          {isLoading ? '🔄 Testing...' : '🚀 Test Google OAuth'}
        </button>
        
        <button 
          onClick={checkSupabaseConfig}
          style={{
            padding: '0.5rem 1rem',
            marginRight: '1rem',
            backgroundColor: '#10b981',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer'
          }}
        >
          🔧 Check Config
        </button>
        
        <button 
          onClick={clearLogs}
          style={{
            padding: '0.5rem 1rem',
            backgroundColor: '#ef4444',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer'
          }}
        >
          🗑️ Clear Logs
        </button>
      </div>

      <div style={{
        backgroundColor: '#1f2937',
        color: '#f3f4f6',
        padding: '1rem',
        borderRadius: '8px',
        maxHeight: '400px',
        overflowY: 'auto',
        fontSize: '0.9rem'
      }}>
        <h3>📋 Logs:</h3>
        {logs.length === 0 ? (
          <p style={{ color: '#9ca3af' }}>No logs yet. Click a button above to start testing.</p>
        ) : (
          logs.map((log, index) => (
            <div key={index} style={{ marginBottom: '0.5rem' }}>
              {log}
            </div>
          ))
        )}
      </div>
      
      <div style={{ marginTop: '2rem', fontSize: '0.9rem', color: '#6b7280' }}>
        <h3>Instructions:</h3>
        <ol>
          <li>Click "Check Config" to verify Supabase connection</li>
          <li>Click "Test Google OAuth" to initiate OAuth flow</li>
          <li>Check the logs for any errors or issues</li>
          <li>If OAuth works, you should be redirected to Google login</li>
        </ol>
      </div>
    </div>
  );
}