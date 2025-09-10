const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('❌ Missing Supabase environment variables');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function testTipSnapsTables() {
  console.log('🔍 Testing TipSnaps tables...');
  
  try {
    // Test if tipsnaps table exists
    const { data: tipsnaps, error: tipsnapsError } = await supabase
      .from('tipsnaps')
      .select('id')
      .limit(1);
    
    if (tipsnapsError) {
      console.error('❌ Tipsnaps table error:', tipsnapsError.message);
      console.log('📝 The tipsnaps table does not exist. You need to run the SQL schema.');
      return false;
    }
    
    console.log('✅ Tipsnaps table exists');
    
    // Test if tipsnaps_likes table exists
    const { data: likes, error: likesError } = await supabase
      .from('tipsnaps_likes')
      .select('id')
      .limit(1);
    
    if (likesError) {
      console.error('❌ Tipsnaps_likes table error:', likesError.message);
      return false;
    }
    
    console.log('✅ Tipsnaps_likes table exists');
    
    // Test if tipsnaps_comments table exists
    const { data: comments, error: commentsError } = await supabase
      .from('tipsnaps_comments')
      .select('id')
      .limit(1);
    
    if (commentsError) {
      console.error('❌ Tipsnaps_comments table error:', commentsError.message);
      return false;
    }
    
    console.log('✅ Tipsnaps_comments table exists');
    
    // Test if tipsnaps_views table exists
    const { data: views, error: viewsError } = await supabase
      .from('tipsnaps_views')
      .select('id')
      .limit(1);
    
    if (viewsError) {
      console.error('❌ Tipsnaps_views table error:', viewsError.message);
      return false;
    }
    
    console.log('✅ Tipsnaps_views table exists');
    
    console.log('🎉 All TipSnaps tables exist and are accessible!');
    return true;
    
  } catch (error) {
    console.error('❌ Error testing tables:', error);
    return false;
  }
}

testTipSnapsTables().then(success => {
  process.exit(success ? 0 : 1);
});
