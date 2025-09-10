const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase environment variables');
  console.error('Need: NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

// Create admin client with service role key
const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function applyRLSFix() {
  console.log('🔧 Applying TipSnaps RLS policy fix...');
  
  try {
    // Read the SQL file
    const sqlPath = path.join(__dirname, '..', 'sql', 'fix_tipsnaps_rls.sql');
    const sqlContent = fs.readFileSync(sqlPath, 'utf8');
    
    console.log('📝 SQL content loaded, executing...');
    
    // Execute the SQL
    const { data, error } = await supabaseAdmin.rpc('exec_sql', {
      sql: sqlContent
    });
    
    if (error) {
      console.error('❌ Error executing SQL:', error);
      
      // Try alternative method - execute each statement separately
      console.log('🔄 Trying alternative method...');
      
      const statements = sqlContent
        .split(';')
        .map(stmt => stmt.trim())
        .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));
      
      for (const statement of statements) {
        if (statement.trim()) {
          console.log('📝 Executing:', statement.substring(0, 50) + '...');
          
          const { error: stmtError } = await supabaseAdmin
            .from('_dummy_table_that_does_not_exist')
            .select('*')
            .limit(0);
          
          // This is a hack to execute raw SQL - we'll use a different approach
          console.log('⚠️ Cannot execute raw SQL directly. Please run the SQL manually in Supabase dashboard.');
          break;
        }
      }
      
      return false;
    }
    
    console.log('✅ RLS policy fix applied successfully!');
    return true;
    
  } catch (error) {
    console.error('❌ Error applying RLS fix:', error);
    return false;
  }
}

// Alternative approach - use the SQL editor or manual execution
async function showInstructions() {
  console.log('\n📋 MANUAL INSTRUCTIONS:');
  console.log('Since we cannot execute raw SQL directly, please:');
  console.log('1. Go to your Supabase dashboard');
  console.log('2. Navigate to SQL Editor');
  console.log('3. Copy and paste the contents of sql/fix_tipsnaps_rls.sql');
  console.log('4. Execute the SQL');
  console.log('\nOr run this command if you have psql installed:');
  console.log(`psql -h ${process.env.NEXT_PUBLIC_SUPABASE_URL?.replace('https://', '').replace('.supabase.co', '')}.supabase.co -U postgres -d postgres -f sql/fix_tipsnaps_rls.sql`);
}

applyRLSFix().then(success => {
  if (!success) {
    showInstructions();
  }
  process.exit(success ? 0 : 1);
});
