import { createClient } from '@supabase/supabase-js'
import dotenv from 'dotenv'

// Load environment variables
dotenv.config({ path: '.env.local' })
dotenv.config()

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !serviceRoleKey) {
  console.error('❌ Missing required environment variables')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
})

async function inspectSchema() {
  try {
    console.log('🔍 Inspecting Database Schema...\n')

    // Use SQL query to get tables and columns
    const { data, error } = await supabase.rpc('exec_sql', {
      sql_query: `
        SELECT 
          t.table_name,
          c.column_name,
          c.data_type,
          c.is_nullable,
          c.column_default
        FROM information_schema.tables t
        LEFT JOIN information_schema.columns c ON t.table_name = c.table_name
        WHERE t.table_schema = 'public' 
        AND t.table_type = 'BASE TABLE'
        AND c.table_schema = 'public'
        ORDER BY t.table_name, c.ordinal_position;
      `
    })

    if (error) {
      console.error('Error getting schema:', error)
      
      // Fallback: try to inspect known tables
      console.log('\n📋 Trying to inspect known tables...')
      const knownTables = ['profiles', 'posts', 'messages', 'conversations', 'transactions', 'subscriptions']
      
      for (const tableName of knownTables) {
        try {
          const { data: sample, error: sampleError } = await supabase
            .from(tableName)
            .select('*')
            .limit(1)
            
          if (!sampleError) {
            console.log(`✅ Table exists: ${tableName}`)
            if (sample && sample.length > 0) {
              console.log(`   Columns: ${Object.keys(sample[0]).join(', ')}`)
            }
          } else {
            console.log(`❌ Table missing or no access: ${tableName}`)
          }
        } catch (e) {
          console.log(`❌ Error with ${tableName}: ${e.message}`)
        }
      }
      return
    }

    // Process the results
    const tables = {}
    data.forEach(row => {
      const tableName = row.table_name
      if (!tables[tableName]) {
        tables[tableName] = []
      }
      if (row.column_name) {
        tables[tableName].push({
          name: row.column_name,
          type: row.data_type,
          nullable: row.is_nullable === 'YES',
          default: row.column_default
        })
      }
    })

    console.log('📊 Database Schema:')
    Object.keys(tables).forEach(tableName => {
      console.log(`\n🔸 Table: ${tableName}`)
      tables[tableName].forEach(col => {
        const nullable = col.nullable ? 'NULL' : 'NOT NULL'
        const defaultVal = col.default ? ` DEFAULT ${col.default}` : ''
        console.log(`  - ${col.name}: ${col.type} ${nullable}${defaultVal}`)
      })
    })

  } catch (error) {
    console.error('❌ Error inspecting schema:', error.message)
  }
}

inspectSchema()
