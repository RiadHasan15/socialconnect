const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('❌ Missing Supabase environment variables');
  process.exit(1);
}

// Create the same client that the frontend uses (with auth configuration)
const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
    flowType: 'pkce'
  }
});

async function testTipSnapCreationWithAuth(userId) {
  console.log('🎬 Testing TipSnap creation with authenticated client for user:', userId);
  
  try {
    // Test data similar to what the frontend is sending
    const tipSnapData = {
      title: "Test TipSnap with Auth",
      description: "Test description with authenticated client",
      video_url: "https://www.instagram.com/reels/DMLhmdnOJwU/",
      source_platform: "instagram",
      original_source: "https://www.instagram.com/reels/DMLhmdnOJwU/",
      aspect_ratio: "9:16",
      hashtags: ["test", "tipsnap", "auth"]
    };
    
    console.log('📝 TipSnap data:', tipSnapData);
    
    // Try to create the TipSnap using the authenticated client
    const { data: tipsnap, error } = await supabase
      .from('tipsnaps')
      .insert({
        user_id: userId,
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
      console.error('❌ Error details:', {
        message: error.message,
        details: error.details,
        hint: error.hint,
        code: error.code
      });
      
      // Check if it's still an auth issue
      if (error.code === '42501') {
        console.log('🔍 This is still an RLS/auth issue. The problem might be:');
        console.log('   1. The user needs to be properly authenticated in the browser');
        console.log('   2. The RLS policy requires auth.uid() to match user_id');
        console.log('   3. The frontend needs to pass the user session to Supabase');
      }
      
      return false;
    }
    
    console.log('✅ TipSnap created successfully:', {
      id: tipsnap.id,
      title: tipsnap.title,
      user_id: tipsnap.user_id
    });
    
    // Clean up - delete the test TipSnap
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
    console.error('❌ Error in testTipSnapCreationWithAuth:', error);
    return false;
  }
}

// Get user ID from command line argument
const userId = process.argv[2];
if (!userId) {
  console.error('❌ Please provide a user ID as an argument');
  console.log('Usage: node scripts/test-tipsnap-with-auth-client.js <user-id>');
  process.exit(1);
}

testTipSnapCreationWithAuth(userId).then(success => {
  process.exit(success ? 0 : 1);
});
