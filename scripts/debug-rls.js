/**
 * Debug RLS - Check what's happening with anonymous access
 */

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config({ path: '.env.local' });
dotenv.config({ path: '.env' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabaseAnon = createClient(supabaseUrl, supabaseAnonKey);
const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

async function debugRLS() {
  console.log('🔍 Debugging RLS Policies...\n');

  // Test 1: Check if we're authenticated
  const { data: { user } } = await supabaseAnon.auth.getUser();
  console.log('Current user status:', user ? 'Authenticated' : 'Anonymous');
  
  // Test 2: Try to access messages with detailed error info
  console.log('\n📨 Testing messages access...');
  const { data: messages, error: messagesError } = await supabaseAnon
    .from('messages')
    .select('*')
    .limit(1);
  
  console.log('Messages result:', {
    data: messages,
    error: messagesError,
    errorCode: messagesError?.code,
    errorMessage: messagesError?.message
  });

  // Test 3: Try to access transactions with detailed error info
  console.log('\n💰 Testing transactions access...');
  const { data: transactions, error: transactionsError } = await supabaseAnon
    .from('transactions')
    .select('*')
    .limit(1);
  
  console.log('Transactions result:', {
    data: transactions,
    error: transactionsError,
    errorCode: transactionsError?.code,
    errorMessage: transactionsError?.message
  });

  // Test 4: Check what tables exist and have data
  console.log('\n📊 Checking table status...');
  const tables = ['messages', 'transactions', 'profiles', 'posts'];
  
  for (const table of tables) {
    const { count, error } = await supabaseAdmin
      .from(table)
      .select('*', { count: 'exact', head: true });
    
    console.log(`${table}: ${count || 0} rows ${error ? `(error: ${error.message})` : ''}`);
  }

  // Test 5: Check RLS policies directly
  console.log('\n🔒 Checking RLS policies...');
  const { data: policies, error: policiesError } = await supabaseAdmin
    .from('pg_policies')
    .select('tablename, policyname, permissive, roles, cmd, qual')
    .in('tablename', ['messages', 'transactions']);
  
  if (policies) {
    policies.forEach(policy => {
      console.log(`Policy: ${policy.tablename}.${policy.policyname}`);
      console.log(`  Command: ${policy.cmd}, Roles: ${policy.roles}, Qual: ${policy.qual}`);
    });
  } else {
    console.log('Error fetching policies:', policiesError);
  }
}

debugRLS().catch(console.error);
