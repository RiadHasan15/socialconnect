/**
 * Create test data to properly test RLS policies
 */

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config({ path: '.env.local' });
dotenv.config({ path: '.env' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

async function createTestData() {
  console.log('🏗️  Creating test data for RLS testing...\n');

  try {
    // First, get an existing user ID from profiles table
    const { data: existingProfiles, error: fetchError } = await supabaseAdmin
      .from('profiles')
      .select('id')
      .limit(1);

    if (fetchError || !existingProfiles || existingProfiles.length === 0) {
      console.log('❌ No existing profiles found to use as test user');
      return;
    }

    const testUserId = existingProfiles[0].id;
    console.log(`✅ Using existing user ID: ${testUserId}`);

    // Create a conversation first (needed for messages)
    const { data: conversation, error: conversationError } = await supabaseAdmin
      .from('conversations')
      .insert({
        id: '11111111-1111-1111-1111-111111111111',
        participant_ids: [testUserId],
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });

    if (conversationError) {
      console.log('❌ Error creating test conversation:', conversationError);
    } else {
      console.log('✅ Test conversation created');
    }

    // Create test messages
    const { data: message, error: messageError } = await supabaseAdmin
      .from('messages')
      .insert({
        id: '87654321-4321-4321-4321-210987654321',
        conversation_id: '11111111-1111-1111-1111-111111111111',
        sender_id: testUserId,
        content: 'Test message for RLS testing',
        message_type: 'text',
        created_at: new Date().toISOString()
      });

    if (messageError) {
      console.log('❌ Error creating test message:', messageError);
    } else {
      console.log('✅ Test message created');
    }

    // Create test transaction
    const { data: transaction, error: transactionError } = await supabaseAdmin
      .from('transactions')
      .insert({
        id: '99999999-9999-9999-9999-999999999999',
        user_id: testUserId,
        type: 'tip',
        amount: 10,
        coins_amount: 10,
        status: 'completed',
        description: 'Test transaction for RLS testing',
        created_at: new Date().toISOString()
      });

    if (transactionError) {
      console.log('❌ Error creating test transaction:', transactionError);
    } else {
      console.log('✅ Test transaction created');
    }

    console.log('\n🎯 Test data creation complete!');
    console.log('Now run: node scripts/debug-rls.js');

  } catch (error) {
    console.error('💥 Error creating test data:', error);
  }
}

createTestData();
