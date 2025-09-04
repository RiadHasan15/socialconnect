const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// Load environment variables
require('dotenv').config();

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing Supabase environment variables');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function setupVisitorTracking() {
  try {
    console.log('🚀 Setting up visitor tracking system...');

    // First, ensure is_admin column exists
    console.log('🔧 Ensuring admin column exists...');
    const fixAdminPath = path.join(__dirname, '..', 'sql', 'fix_visitor_tracking_admin.sql');
    const fixAdminSql = fs.readFileSync(fixAdminPath, 'utf8');
    
    const { error: fixError } = await supabase.rpc('exec_sql', { sql: fixAdminSql });
    if (fixError) {
      console.error('❌ Error fixing admin column:', fixError);
      process.exit(1);
    }

    // Read the main SQL file
    const sqlPath = path.join(__dirname, '..', 'sql', 'create_visitor_tracking.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');

    // Execute the SQL
    const { data, error } = await supabase.rpc('exec_sql', { sql });

    if (error) {
      console.error('❌ Error setting up visitor tracking:', error);
      process.exit(1);
    }

    console.log('✅ Visitor tracking system setup complete!');
    console.log('');
    console.log('📊 Created tables:');
    console.log('  - visitor_sessions (tracks unique visitors)');
    console.log('  - page_views (tracks page views)');
    console.log('  - conversion_events (tracks conversions)');
    console.log('');
    console.log('🔧 Created functions:');
    console.log('  - get_unique_visitors()');
    console.log('  - get_page_views()');
    console.log('  - update_visitor_session()');
    console.log('');
    console.log('🔒 RLS policies configured for admin access');
    console.log('');
    console.log('🎯 Next steps:');
    console.log('  1. Import useVisitorTracking hook in your _app.tsx');
    console.log('  2. Add conversion tracking to key user actions');
    console.log('  3. View real visitor data in admin dashboard');

  } catch (error) {
    console.error('❌ Setup failed:', error);
    process.exit(1);
  }
}

// Run the setup
setupVisitorTracking();
