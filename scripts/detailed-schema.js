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

async function getDetailedSchema() {
  console.log('🔍 Getting detailed schema for each table...\n')
  
  const tables = ['profiles', 'posts', 'messages', 'conversations', 'transactions', 'subscriptions']
  
  for (const tableName of tables) {
    try {
      console.log(`📊 Table: ${tableName}`)
      console.log('='.repeat(40))
      
      // Get a sample row to see all columns and their types
      const { data, error } = await supabase
        .from(tableName)
        .select('*')
        .limit(1)
        
      if (error) {
        console.log(`❌ Error accessing ${tableName}: ${error.message}`)
        continue
      }
      
      if (data && data.length > 0) {
        const sampleRow = data[0]
        console.log('Columns found:')
        Object.entries(sampleRow).forEach(([key, value]) => {
          const valueType = typeof value
          const preview = value !== null && value !== undefined ? 
            (valueType === 'string' && value.length > 50 ? value.substring(0, 50) + '...' : String(value)) : 
            'null'
          console.log(`  - ${key}: ${valueType} (example: ${preview})`)
        })
      } else {
        console.log('Table exists but has no data to sample')
        
        // Try to get column info from the table structure
        const { data: emptyData, error: emptyError } = await supabase
          .from(tableName)
          .select('*')
          .limit(0)
        
        if (!emptyError) {
          console.log('Table structure confirmed - columns will be visible when data exists')
        }
      }
      
      console.log('')
      
    } catch (error) {
      console.log(`❌ Error with ${tableName}: ${error.message}\n`)
    }
  }
}

getDetailedSchema()
