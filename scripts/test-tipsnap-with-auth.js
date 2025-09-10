const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('❌ Missing Supabase environment variables');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function testTipSnapWithAuth(userId) {
  console.log('🎬 Testing TipSnap creation with proper auth for user:', userId);
  
  try {
    // First, let's check if we can get the user's session
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();
    
    if (sessionError) {
      console.error('❌ Error getting session:', sessionError);
    }
    
    console.log('🔐 Current session:', session ? 'Authenticated' : 'Not authenticated');
    
    if (!session) {
      console.log('⚠️ No active session. This is likely the issue.');
      console.log('📝 The frontend needs to be properly authenticated to create TipSnaps.');
      console.log('📝 The RLS policy requires auth.uid() to match the user_id.');
      return false;
    }
    
    console.log('👤 Authenticated user:', session.user.id);
    
    // Test data
    const tipSnapData = {
      title: "Test TipSnap with Auth",
      description: "Test description",
      video_url: "https://www.instagram.com/reels/DMLhmdnOJwU/",
      source_platform: "instagram",
      original_source: "https://www.instagram.com/reels/DMLhmdnOJwU/",
      aspect_ratio: "9:16",
      hashtags: ["test", "tipsnap"]
    };
    
    console.log('📝 TipSnap data:', tipSnapData);
    
    // Try to create the TipSnap with authenticated user
    const { data: tipsnap, error } = await supabase
      .from('tipsnaps')
      .insert({
        user_id: session.user.id, // Use the authenticated user's ID
        title: tipSnapData.title,
        description: tipSnapData.description,
        video_url: tipSnapData.video_url,
        source_platform: tipSnapData.source_platform,
        original_source: tipSnapData.original_source,
        aspect_ratio: tipSnapData.aspect_ratio,
        hashtags: tipSnapData.hashtags,
        is_private: false
      })
      .select(`
        *,
        user:profiles(id, username, display_name, avatar_url, plan)
      `)
      .single();
    
    if (error) {
      console.error('❌ Error creating TipSnap:', error);
      return false;
    }
    
    console.log('✅ TipSnap created successfully:', {
      id: tipsnap.id,
      title: tipsnap.title,
      user_id: tipsnap.user_id
    });
    
    // Clean up
    const { error: deleteError } = await supabase
      .from('tipsnaps')
      .delete()
      .eq('id', tipsnap.id);
    
    if (deleteError) {
      console.log('⚠️ Warning: Could not delete test TipSnap:', deleteError.message);
    } else {
      console.log('🧹 Test TipSnap cleaned up');
    }
    
    return true;
    
  } catch (error) {
    console.error('❌ Error in testTipSnapWithAuth:', error);
    return false;
  }
}

// Get user ID from command line argument
const userId = process.argv[2];
if (!userId) {
  console.error('❌ Please provide a user ID as an argument');
  console.log('Usage: node scripts/test-tipsnap-with-auth.js <user-id>');
  process.exit(1);
}

testTipSnapWithAuth(userId).then(success => {
  process.exit(success ? 0 : 1);
});
