const { createClient } = require('@supabase/supabase-js');

// Load environment variables
require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing Supabase configuration');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function fixAmbiguousUserIdPolicies() {
  console.log('🔧 Fixing ambiguous user_id column references in RLS policies...');
  
  const sqlQueries = [
    // Drop and recreate the problematic policy
    `DROP POLICY IF EXISTS "Premium posts require authentication" ON posts;`,
    
    `CREATE POLICY "Premium posts require authentication" ON posts
     FOR SELECT USING (
         is_premium = FALSE OR 
         (auth.uid() IS NOT NULL AND (
             auth.uid() = posts.user_id OR
             EXISTS(
                 SELECT 1 FROM subscriptions 
                 WHERE subscriber_id = auth.uid() 
                 AND creator_id = posts.user_id 
                 AND status = 'active'
             )
         ))
     );`,
    
    // Update other policies for consistency
    `DROP POLICY IF EXISTS "Users can insert their own posts" ON posts;`,
    `CREATE POLICY "Users can insert their own posts" ON posts
     FOR INSERT WITH CHECK (auth.uid() = posts.user_id);`,
    
    `DROP POLICY IF EXISTS "Users can update their own posts" ON posts;`,
    `CREATE POLICY "Users can update their own posts" ON posts
     FOR UPDATE USING (auth.uid() = posts.user_id);`,
    
    `DROP POLICY IF EXISTS "Users can delete their own posts" ON posts;`,
    `CREATE POLICY "Users can delete their own posts" ON posts
     FOR DELETE USING (auth.uid() = posts.user_id);`
  ];
  
  for (const query of sqlQueries) {
    console.log(`Executing: ${query.substring(0, 50)}...`);
    
    const { error } = await supabase.rpc('exec_sql', { sql: query });
    
    if (error) {
      console.error(`❌ Error executing query: ${error.message}`);
      // Try direct SQL execution instead
      const { error: directError } = await supabase
        .from('_sql_exec')
        .insert({ query });
      
      if (directError) {
        console.error(`❌ Direct SQL execution also failed: ${directError.message}`);
        console.log('Trying raw SQL execution...');
        
        // Alternative approach - try to execute via raw SQL
        try {
          const { error: rawError } = await supabase.rpc('exec', { sql: query });
          if (rawError) {
            console.error(`❌ Raw SQL execution failed: ${rawError.message}`);
            console.log('⚠️  You may need to execute this SQL manually in the Supabase dashboard:');
            console.log(query);
            console.log('---');
          } else {
            console.log('✅ Query executed successfully via raw SQL');
          }
        } catch (rawErr) {
          console.error(`❌ Exception during raw SQL execution: ${rawErr.message}`);
          console.log('⚠️  Please execute this SQL manually in the Supabase dashboard:');
          console.log(query);
          console.log('---');
        }
      } else {
        console.log('✅ Query executed successfully via direct SQL');
      }
    } else {
      console.log('✅ Query executed successfully');
    }
  }
  
  console.log('🎉 Policy fix completed!');
  console.log('');
  console.log('If any queries failed above, please execute them manually in your Supabase dashboard:');
  console.log('1. Go to https://supabase.com/dashboard');
  console.log('2. Select your project');
  console.log('3. Go to SQL Editor');
  console.log('4. Execute the failed queries one by one');
}

fixAmbiguousUserIdPolicies().catch(console.error);
