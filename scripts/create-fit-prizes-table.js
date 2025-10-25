/**
 * Script to create fit_prizes table and sample data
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
    console.log('Creating fit_prizes table...');
    
    // Create the table
    const createTableSQL = `
      CREATE TABLE IF NOT EXISTS fit_prizes (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        month_key TEXT NOT NULL,
        title TEXT NOT NULL,
        description TEXT,
        image_url TEXT,
        prize_value DECIMAL(10,2),
        currency TEXT DEFAULT 'GBP',
        is_active BOOLEAN NOT NULL DEFAULT TRUE,
        start_at TIMESTAMPTZ,
        end_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `;
    
    const { error: createError } = await supabase.rpc('exec_sql', { sql: createTableSQL });
    
    if (createError) {
      console.error('Error creating table:', createError);
      return;
    }
    
    console.log('✓ fit_prizes table created successfully');
    
    // Create index
    const createIndexSQL = `
      CREATE UNIQUE INDEX IF NOT EXISTS idx_fit_prizes_month_active 
      ON fit_prizes(month_key) WHERE is_active = TRUE;
    `;
    
    const { error: indexError } = await supabase.rpc('exec_sql', { sql: createIndexSQL });
    
    if (indexError) {
      console.error('Error creating index:', indexError);
    } else {
      console.log('✓ Index created successfully');
    }
    
    // Enable RLS
    const enableRLSSQL = `ALTER TABLE fit_prizes ENABLE ROW LEVEL SECURITY;`;
    const { error: rlsError } = await supabase.rpc('exec_sql', { sql: enableRLSSQL });
    
    if (rlsError) {
      console.error('Error enabling RLS:', rlsError);
    } else {
      console.log('✓ RLS enabled');
    }
    
    // Create RLS policy
    const createPolicySQL = `
      CREATE POLICY "Public can view active fit prizes"
      ON fit_prizes FOR SELECT
      USING (TRUE);
    `;
    
    const { error: policyError } = await supabase.rpc('exec_sql', { sql: createPolicySQL });
    
    if (policyError) {
      console.error('Error creating policy:', policyError);
    } else {
      console.log('✓ RLS policy created');
    }
    
    // Grant permissions
    const grantSQL = `GRANT SELECT ON fit_prizes TO anon, authenticated;`;
    const { error: grantError } = await supabase.rpc('exec_sql', { sql: grantSQL });
    
    if (grantError) {
      console.error('Error granting permissions:', grantError);
    } else {
      console.log('✓ Permissions granted');
    }
    
    // Now create a sample prize for the current month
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
