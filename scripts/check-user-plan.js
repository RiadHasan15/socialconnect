const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('❌ Missing Supabase environment variables');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function checkUserPlan(userId) {
  console.log('🔍 Checking user plan for:', userId);
  
  try {
    const { data: profile, error } = await supabase
      .from('profiles')
      .select('id, username, plan, is_creator')
      .eq('id', userId)
      .single();
    
    if (error) {
      console.error('❌ Error fetching user profile:', error);
      return false;
    }
    
    if (!profile) {
      console.error('❌ User profile not found');
      return false;
    }
    
    console.log('👤 User Profile:', {
      id: profile.id,
      username: profile.username,
      plan: profile.plan,
      is_creator: profile.is_creator
    });
    
    const allowedPlans = ['pro', 'elite', 'creator'];
    const userPlan = profile.plan?.toLowerCase();
    
    if (!userPlan || !allowedPlans.includes(userPlan)) {
      console.log('❌ User plan does not allow TipSnap creation');
      console.log('📝 Allowed plans:', allowedPlans);
      console.log('📝 User plan:', userPlan);
      return false;
    }
    
    console.log('✅ User has permission to create TipSnaps');
    return true;
    
  } catch (error) {
    console.error('❌ Error checking user plan:', error);
    return false;
  }
}

// Get user ID from command line argument
const userId = process.argv[2];
if (!userId) {
  console.error('❌ Please provide a user ID as an argument');
  console.log('Usage: node scripts/check-user-plan.js <user-id>');
  process.exit(1);
}

checkUserPlan(userId).then(success => {
  process.exit(success ? 0 : 1);
});
