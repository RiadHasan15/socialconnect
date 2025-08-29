// Simple script to check if we have data in Supabase
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

async function checkData() {
  console.log('🔍 Checking Supabase data...\n');
  
  try {
    // Check profiles
    const { data: profiles, error: profilesError } = await supabase
      .from('profiles')
      .select('id, username, display_name, plan')
      .limit(5);
    
    if (profilesError) {
      console.error('❌ Error fetching profiles:', profilesError.message);
    } else {
      console.log(`✅ Found ${profiles.length} profiles:`);
      profiles.forEach(p => console.log(`  - ${p.display_name} (@${p.username}) - ${p.plan}`));
    }
    
    // Check posts
    const { data: posts, error: postsError } = await supabase
      .from('posts')
      .select('id, caption, is_premium, created_at')
      .limit(5);
    
    if (postsError) {
      console.error('❌ Error fetching posts:', postsError.message);
    } else {
      console.log(`\n✅ Found ${posts.length} posts:`);
      posts.forEach(p => console.log(`  - "${p.caption?.substring(0, 50)}..." (${p.is_premium ? 'Premium' : 'Free'})`));
    }
    
    if (profiles.length === 0 && posts.length === 0) {
      console.log('\n⚠️  No data found! You need to run the test-data.sql script in Supabase.');
      console.log('   Go to your Supabase dashboard > SQL Editor > run supabase/test-data.sql');
    }
    
  } catch (error) {
    console.error('❌ Connection error:', error.message);
  }
}

checkData();
