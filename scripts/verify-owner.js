const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing Supabase environment variables');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function verifyOwner() {
  try {
    console.log('🔍 Looking for innocentcity@gmail.com user...');
    
    // First, find the user by email
    const { data: authUser, error: authError } = await supabase.auth.admin.getUserByEmail('innocentcity@gmail.com');
    
    if (authError) {
      console.error('Error finding user:', authError);
      return;
    }
    
    if (!authUser.user) {
      console.error('User innocentcity@gmail.com not found');
      return;
    }
    
    console.log('✅ Found user:', authUser.user.id);
    
    // Update the profile to make them verified
    const { data: profileData, error: profileError } = await supabase
      .from('profiles')
      .update({
        creator_mode_status: 'approved',
        is_creator: true,
        is_admin: true,
        plan: 'elite'
      })
      .eq('id', authUser.user.id)
      .select();
    
    if (profileError) {
      console.error('Error updating profile:', profileError);
      return;
    }
    
    console.log('✅ Profile updated successfully');
    
    // Create a verification record
    const { data: verificationData, error: verificationError } = await supabase
      .from('creator_verifications')
      .insert({
        user_id: authUser.user.id,
        status: 'approved',
        submitted_at: new Date().toISOString(),
        reviewed_at: new Date().toISOString(),
        review_notes: 'Website owner - automatically verified',
        verification_documents: [],
        business_info: { type: 'website_owner' },
        personal_info: { verified_by: 'system' }
      });
    
    if (verificationError) {
      console.error('Error creating verification record:', verificationError);
      return;
    }
    
    console.log('✅ Verification record created successfully');
    console.log('🎉 innocentcity@gmail.com is now verified as website owner!');
    
    // Verify the changes
    const { data: finalCheck, error: checkError } = await supabase
      .from('profiles')
      .select(`
        id,
        email,
        username,
        display_name,
        creator_mode_status,
        is_creator,
        is_admin,
        plan
      `)
      .eq('email', 'innocentcity@gmail.com')
      .single();
    
    if (!checkError && finalCheck) {
      console.log('\n📋 Final Status:');
      console.log('Email:', finalCheck.email);
      console.log('Username:', finalCheck.username);
      console.log('Display Name:', finalCheck.display_name);
      console.log('Creator Status:', finalCheck.creator_mode_status);
      console.log('Is Creator:', finalCheck.is_creator);
      console.log('Is Admin:', finalCheck.is_admin);
      console.log('Plan:', finalCheck.plan);
    }
    
  } catch (error) {
    console.error('Unexpected error:', error);
  }
}

verifyOwner();