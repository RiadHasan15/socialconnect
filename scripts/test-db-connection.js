const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase client
const supabaseUrl = 'https://ykcpjpnmqbfvrvljbvnk.supabase.co';
const supabaseServiceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlrY3BqcG5tcWJmdnJ2bGpidm5rIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTcyNjQzMDQ2NCwiZXhwIjoyMDQyMDA2NDY0fQ.5cKb2CZYCvTSEXlVOUNGl3Y3OdGoCzOWQ-YBHw_fSZY';

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function testConnection() {
    try {
        console.log('Testing Supabase connection...');
        
        // Test basic connection
        const { data, error } = await supabase
            .from('profiles')
            .select('id')
            .limit(1);
        
        if (error) {
            console.error('Connection test failed:', error);
            return false;
        }
        
        console.log('✅ Connection successful!');
        
        // Test if we can create a simple table to verify schema syntax
        console.log('Testing table creation...');
        const testQuery = `
            CREATE TABLE IF NOT EXISTS test_content_access_control (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                content_id TEXT NOT NULL,
                content_type TEXT NOT NULL CHECK (content_type IN ('post', 'message')),
                created_at TIMESTAMPTZ DEFAULT NOW()
            );
        `;
        
        // Use SQL function if available
        const result = await supabase.rpc('exec_sql', { sql: testQuery });
        
        if (result.error) {
            console.error('Table creation test failed:', result.error);
            return false;
        }
        
        console.log('✅ Table creation test successful!');
        
        // Clean up test table
        const cleanup = await supabase.rpc('exec_sql', { 
            sql: 'DROP TABLE IF EXISTS test_content_access_control;' 
        });
        
        console.log('✅ Test completed successfully!');
        return true;
        
    } catch (error) {
        console.error('Test failed:', error);
        return false;
    }
}

testConnection();
