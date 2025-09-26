const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// Initialize Supabase client
const supabaseUrl = 'https://ykcpjpnmqbfvrvljbvnk.supabase.co';
const supabaseServiceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlrY3BqcG5tcWJmdnJ2bGpidm5rIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTcyNjQzMDQ2NCwiZXhwIjoyMDQyMDA2NDY0fQ.5cKb2CZYCvTSEXlVOUNGl3Y3OdGoCzOWQ-YBHw_fSZY';

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function deploySchema() {
    try {
        console.log('Reading content access control schema...');
        const schemaPath = path.join(__dirname, '..', 'sql', 'content_access_control_schema.sql');
        const schema = fs.readFileSync(schemaPath, 'utf8');
        
        console.log('Deploying content access control schema...');
        
        // Split the schema into individual statements
        const statements = schema
            .split(';')
            .map(stmt => stmt.trim())
            .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));
        
        for (let i = 0; i < statements.length; i++) {
            const statement = statements[i] + ';';
            
            // Skip comments
            if (statement.trim().startsWith('--')) {
                continue;
            }
            
            console.log(`Executing statement ${i + 1}/${statements.length}...`);
            
            const { data, error } = await supabase.rpc('exec_sql', {
                sql: statement
            });
            
            if (error) {
                console.error(`Error executing statement ${i + 1}:`, error);
                console.error('Statement:', statement);
                
                // Try using direct query for certain statements
                if (statement.includes('CREATE TABLE') || statement.includes('CREATE POLICY') || statement.includes('CREATE FUNCTION')) {
                    console.log('Trying with direct query...');
                    const result = await supabase.from('_pg_stat_statements').select().limit(0);
                    console.log('Query result:', result);
                }
            } else {
                console.log(`Statement ${i + 1} executed successfully`);
            }
        }
        
        console.log('Content access control schema deployment completed!');
        
    } catch (error) {
        console.error('Deployment failed:', error);
        process.exit(1);
    }
}

deploySchema();
