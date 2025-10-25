/**
 * Script to check and create sample fit prizes
 */

const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing required environment variables');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function checkAndCreatePrizes() {
  try {
    console.log('Checking fit_prizes table...');
    
    // Get current month key
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const currentMonthKey = `${year}-${month}`;
    
    console.log(`Current month key: ${currentMonthKey}`);
    
    // Check if table exists and has any prizes
    const { data: prizes, error: fetchError } = await supabase
      .from('fit_prizes')
      .select('*')
      .order('month_key', { ascending: false });
    
    if (fetchError) {
      console.error('Error fetching prizes:', fetchError);
      return;
    }
    
    console.log(`Found ${prizes?.length || 0} existing prizes`);
    
    if (prizes && prizes.length > 0) {
      console.log('Existing prizes:');
      prizes.forEach(prize => {
        console.log(`- ${prize.month_key}: ${prize.title} (active: ${prize.is_active})`);
      });
    }
    
    // Check if there's an active prize for current month
    const currentMonthPrize = prizes?.find(p => p.month_key === currentMonthKey && p.is_active);
    
    if (!currentMonthPrize) {
      console.log(`No active prize found for ${currentMonthKey}. Creating sample prize...`);
      
      const { data: newPrize, error: insertError } = await supabase
        .from('fit_prizes')
        .insert({
          month_key: currentMonthKey,
          title: 'October 2025 Prize',
          description: 'Win amazing prizes by participating in Rate My Fit!',
          image_url: null,
          prize_value: 100,
          currency: 'GBP',
          is_active: true,
          start_at: new Date().toISOString(),
          end_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString() // 30 days from now
        })
        .select()
        .single();
      
      if (insertError) {
        console.error('Error creating prize:', insertError);
        return;
      }
      
      console.log('Created sample prize:', newPrize);
    } else {
      console.log(`Active prize already exists for ${currentMonthKey}: ${currentMonthPrize.title}`);
    }
    
  } catch (error) {
    console.error('Script error:', error);
  }
}

checkAndCreatePrizes();
