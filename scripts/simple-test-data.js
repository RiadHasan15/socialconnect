/**
 * Simple test data creation for RLS testing
 */

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config({ path: '.env.local' });
dotenv.config({ path: '.env' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

async function createSimpleTestData() {
  console.log('🔧 Creating minimal test data...\n');

  try {
    // Get existing user
    const { data: existingProfiles } = await supabaseAdmin
      .from('profiles')
      .select('id')
      .limit(1);

    const testUserId = existingProfiles[0].id;
    console.log(`Using user ID: ${testUserId}`);

    // Try to insert into messages with minimal data
    const { data: message, error: messageError } = await supabaseAdmin
      .from('messages')
      .insert({
        sender_id: testUserId,
        content: 'Test message for RLS'
      });

    console.log('Message insert result:', { data: message, error: messageError });

    // Try to insert into transactions with minimal data
    const { data: transaction, error: transactionError } = await supabaseAdmin
      .from('transactions')
      .insert({
        user_id: testUserId,
        amount: 10,
        type: 'test'
      });

    console.log('Transaction insert result:', { data: transaction, error: transactionError });

  } catch (error) {
    console.error('Error:', error);
  }
}

createSimpleTestData();
