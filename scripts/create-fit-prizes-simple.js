/**
 * Script to create fit_prizes table using direct SQL execution
 */

const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing required environment variables');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function createFitPrizesTable() {
  try {
    console.log('Creating fit_prizes table using direct SQL...');
    
    // Try to create the table using a raw SQL query
    const { data, error } = await supabase
      .from('information_schema.tables')
      .select('table_name')
      .eq('table_name', 'fit_prizes')
      .eq('table_schema', 'public');
    
    if (error) {
      console.error('Error checking table existence:', error);
      return;
    }
    
    if (data && data.length > 0) {
      console.log('✓ fit_prizes table already exists');
    } else {
      console.log('Table does not exist. You need to run the SQL schema manually in Supabase dashboard.');
      console.log('Please execute the following SQL in your Supabase SQL Editor:');
      console.log('');
      console.log('-- Create fit_prizes table');
      console.log('CREATE TABLE IF NOT EXISTS fit_prizes (');
      console.log('  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),');
      console.log('  month_key TEXT NOT NULL,');
      console.log('  title TEXT NOT NULL,');
      console.log('  description TEXT,');
      console.log('  image_url TEXT,');
      console.log('  prize_value DECIMAL(10,2),');
      console.log('  currency TEXT DEFAULT \'GBP\',');
      console.log('  is_active BOOLEAN NOT NULL DEFAULT TRUE,');
      console.log('  start_at TIMESTAMPTZ,');
      console.log('  end_at TIMESTAMPTZ,');
      console.log('  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),');
      console.log('  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()');
      console.log(');');
      console.log('');
      console.log('-- Create index');
      console.log('CREATE UNIQUE INDEX IF NOT EXISTS idx_fit_prizes_month_active');
      console.log('ON fit_prizes(month_key) WHERE is_active = TRUE;');
      console.log('');
      console.log('-- Enable RLS');
      console.log('ALTER TABLE fit_prizes ENABLE ROW LEVEL SECURITY;');
      console.log('');
      console.log('-- Create policy');
      console.log('CREATE POLICY "Public can view active fit prizes"');
      console.log('ON fit_prizes FOR SELECT');
      console.log('USING (TRUE);');
      console.log('');
      console.log('-- Grant permissions');
      console.log('GRANT SELECT ON fit_prizes TO anon, authenticated;');
      console.log('');
      console.log('After running the SQL, you can test the API again.');
      return;
    }
    
    // If table exists, try to create a sample prize
    console.log('Creating sample prize for current month...');
    
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const currentMonthKey = `${year}-${month}`;
    
    const { data: newPrize, error: insertError } = await supabase
      .from('fit_prizes')
      .insert({
        month_key: currentMonthKey,
        title: `${month === '10' ? 'October' : 'Current Month'} 2025 Prize`,
        description: 'Win amazing prizes by participating in Rate My Fit!',
        image_url: null,
        prize_value: 100,
        currency: 'GBP',
        is_active: true,
        start_at: new Date().toISOString(),
        end_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
      })
      .select()
      .single();
    
    if (insertError) {
      console.error('Error creating sample prize:', insertError);
    } else {
      console.log('✓ Sample prize created:', newPrize);
    }
    
  } catch (error) {
    console.error('Script error:', error);
  }
}

createFitPrizesTable();
