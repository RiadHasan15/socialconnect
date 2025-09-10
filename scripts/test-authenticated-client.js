const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

console.log('🔍 Testing authenticated Supabase client...');
console.log('🔍 Supabase URL:', supabaseUrl ? 'Set' : 'Missing');
console.log('🔍 Supabase Key:', supabaseAnonKey ? 'Set' : 'Missing');

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function testClient() {
  try {
    console.log('🔍 Testing basic connection...');
    
    // Test basic connection
    const { data, error } = await supabase
      .from('profiles')
      .select('id, username, plan')
      .limit(1);
    
    if (error) {
      console.error('❌ Database connection error:', error);
    } else {
      console.log('✅ Database connection successful');
      console.log('📊 Sample data:', data);
    }
    
    // Test with specific user ID
    console.log('🔍 Testing with specific user ID...');
    const userId = 'ba191edd-18c5-461f-9886-13af56bbe9a8';
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('id, username, plan')
      .eq('id', userId)
      .single();
    
    if (profileError) {
      console.error('❌ Profile fetch error:', profileError);
    } else {
      console.log('✅ Profile fetch successful:', profile);
    }
    
  } catch (error) {
    console.error('❌ Test error:', error);
  }
}

testClient();
