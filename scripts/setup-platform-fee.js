/**
 * Setup Platform Fee System
 * Simple script to initialize the platform fee system
 */

const { createClient } = require('@supabase/supabase-js');

// You'll need to set these environment variables
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing required environment variables:');
  console.error('- NEXT_PUBLIC_SUPABASE_URL');
  console.error('- SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function setupPlatformFeeSystem() {
  try {
    console.log('Setting up platform fee system...');

    // First, check if the table exists and has any data
    const { data: existingConfigs, error: checkError } = await supabase
      .from('platform_fee_configs')
      .select('*')
      .eq('is_active', true);

    if (checkError) {
      console.error('Error checking existing configs:', checkError);
      return;
    }

    if (existingConfigs && existingConfigs.length > 0) {
      console.log('Platform fee system already configured:');
      console.log(`Current fee: ${existingConfigs[0].fee_percentage}%`);
      return;
    }

    // Create default configuration
    const { data: newConfig, error: insertError } = await supabase
      .from('platform_fee_configs')
      .insert({
        fee_percentage: 5.00,
        minimum_fee: 0.00,
        maximum_fee: 1000.00,
        is_active: true,
        effective_date: new Date().toISOString(),
        created_by: null // Will be updated when first admin makes changes
      })
      .select()
      .single();

    if (insertError) {
      console.error('Error creating default config:', insertError);
      return;
    }

    console.log('✅ Platform fee system initialized successfully!');
    console.log(`Default fee: ${newConfig.fee_percentage}%`);
    console.log(`Config ID: ${newConfig.id}`);

    // Test the fee calculation
    const { data: testCalculation, error: calcError } = await supabase
      .rpc('calculate_platform_fee', { transaction_amount: 100.00 });

    if (calcError) {
      console.log('⚠️  Fee calculation function not available yet');
    } else {
      console.log('✅ Fee calculation test:');
      console.log(`  $100 transaction → $${testCalculation[0].final_fee} fee → $${testCalculation[0].net_amount} net`);
    }

  } catch (error) {
    console.error('Setup failed:', error);
  }
}

// Run the setup
setupPlatformFeeSystem();
