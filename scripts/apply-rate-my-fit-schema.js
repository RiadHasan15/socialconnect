/**
 * Script to apply Rate My Fit schema to Supabase
 */

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing required environment variables');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function applySchema() {
  try {
    console.log('Reading Rate My Fit schema...');
    
    const schemaPath = path.join(__dirname, '..', 'supabase', 'rate_my_fit_schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');
    
    console.log('Applying schema to database...');
    
    // Split the schema into individual statements
    const statements = schema
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));
    
    console.log(`Found ${statements.length} SQL statements to execute`);
    
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];
      if (statement.trim()) {
        console.log(`Executing statement ${i + 1}/${statements.length}...`);
        
        try {
          const { error } = await supabase.rpc('exec_sql', { sql: statement });
          if (error) {
            console.error(`Error in statement ${i + 1}:`, error);
            // Continue with other statements
          } else {
            console.log(`✓ Statement ${i + 1} executed successfully`);
          }
        } catch (err) {
          console.error(`Exception in statement ${i + 1}:`, err.message);
        }
      }
    }
    
    console.log('Schema application completed!');
    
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

applySchema();
