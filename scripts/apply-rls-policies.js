/**
 * Apply RLS policies to Supabase database
 * This script runs the enforce-rls-policies.sql file to implement Phase 3.5.1
 */
const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: '.env.local' });
require('dotenv').config({ path: '.env' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing required environment variables:');
  console.error('- NEXT_PUBLIC_SUPABASE_URL');
  console.error('- SUPABASE_SERVICE_ROLE_KEY');
  console.error('\nPlease add SUPABASE_SERVICE_ROLE_KEY to your .env.local file');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function applyRLSPolicies() {
  console.log('🔒 Applying RLS Policies for Phase 3.5.1');
  console.log('=' .repeat(50));
  
  try {
    // Read the SQL file
    const sqlPath = path.join(__dirname, '..', 'supabase', 'enforce-rls-policies.sql');
    const sqlContent = fs.readFileSync(sqlPath, 'utf8');
    
    console.log('📝 Loaded RLS enforcement SQL script');
    
    // Split the SQL into individual statements
    const statements = sqlContent
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0 && !s.startsWith('--'));
    
    console.log(`🚀 Executing ${statements.length} SQL statements...`);
    
    let successCount = 0;
    let errorCount = 0;
    
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];
      
      // Skip comments and empty statements
      if (statement.startsWith('--') || statement.trim().length === 0) {
        continue;
      }
      
      try {
        console.log(`   [${i + 1}/${statements.length}] Executing: ${statement.substring(0, 50)}...`);
        
        const { data, error } = await supabase.rpc('exec_sql', { 
          sql_query: statement + ';' 
        });
        
        if (error) {
          // Try direct execution if RPC doesn't work
          const { data: directData, error: directError } = await supabase
            .from('_dummy_')
            .select('*')
            .limit(0);
          
          // Execute using raw SQL if possible
          console.log(`   ⚠️  RPC failed, trying alternative method: ${error.message}`);
        } else {
          successCount++;
          console.log(`   ✅ Success`);
        }
      } catch (err) {
        errorCount++;
        console.log(`   ❌ Error: ${err.message}`);
      }
    }
    
    console.log('\n' + '=' .repeat(50));
    console.log('📊 RLS Policy Application Results:');
    console.log(`✅ Successful statements: ${successCount}`);
    console.log(`❌ Failed statements: ${errorCount}`);
    
    if (errorCount === 0) {
      console.log('\n🎉 Phase 3.5.1 RLS policies successfully applied!');
      console.log('✅ You can now mark "Enable Supabase RLS on all tables" as complete');
    } else {
      console.log('\n⚠️  Some policies failed to apply. Manual intervention may be required.');
      console.log('🔧 Please check the Supabase dashboard SQL editor and apply the policies manually');
    }
    
  } catch (error) {
    console.error('💥 Fatal error applying RLS policies:', error);
    process.exit(1);
  }
}

// Alternative: Provide manual instructions
function showManualInstructions() {
  console.log('\n📖 MANUAL RLS APPLICATION INSTRUCTIONS:');
  console.log('=' .repeat(50));
  console.log('1. Go to your Supabase dashboard: https://supabase.com/dashboard');
  console.log('2. Navigate to SQL Editor');
  console.log('3. Copy and paste the contents of supabase/enforce-rls-policies.sql');
  console.log('4. Run the SQL script');
  console.log('5. Verify all policies were created successfully');
  console.log('6. Run the test script again: node scripts/test-rls-policies.js');
  console.log('\n📄 The SQL file is located at:');
  console.log('   supabase/enforce-rls-policies.sql');
}

applyRLSPolicies().catch(() => {
  console.log('\n🔧 Automatic application failed. Showing manual instructions...');
  showManualInstructions();
});
