import { createClient } from '@supabase/supabase-js'
import fs from 'fs'
import path from 'path'
import dotenv from 'dotenv'

// Load environment variables
dotenv.config({ path: '.env.local' })
dotenv.config()

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !serviceRoleKey) {
  console.error('❌ Missing required environment variables:')
  if (!supabaseUrl) console.error('- NEXT_PUBLIC_SUPABASE_URL')
  if (!serviceRoleKey) console.error('- SUPABASE_SERVICE_ROLE_KEY')
  process.exit(1)
}

// Create Supabase client with service role key
const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
})

async function runSqlFile(filePath) {
  try {
    console.log(`🔧 Reading SQL file: ${filePath}`)
    const sqlContent = fs.readFileSync(filePath, 'utf8')
    
    console.log(`📝 Executing SQL content...`)
    
    // Split the SQL content by semicolons and filter out empty statements
    const statements = sqlContent
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'))
    
    console.log(`📊 Found ${statements.length} SQL statements to execute`)
    
    let successCount = 0
    let failCount = 0
    
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i]
      console.log(`\n[${i + 1}/${statements.length}] Executing: ${statement.substring(0, 50)}...`)
      
      try {
        const { error } = await supabase.rpc('exec_sql', { sql_query: statement })
        
        if (error) {
          console.log(`   ❌ Error: ${error.message}`)
          failCount++
        } else {
          console.log(`   ✅ Success`)
          successCount++
        }
      } catch (err) {
        console.log(`   ❌ Exception: ${err.message}`)
        failCount++
      }
    }
    
    console.log(`\n📊 Execution Summary:`)
    console.log(`✅ Successful: ${successCount}`)
    console.log(`❌ Failed: ${failCount}`)
    console.log(`📈 Success Rate: ${((successCount / statements.length) * 100).toFixed(1)}%`)
    
    if (failCount > 0) {
      console.log(`\n⚠️  Some statements failed. This might be expected for DROP POLICY statements if policies don't exist.`)
    }
    
  } catch (error) {
    console.error('❌ Error reading or executing SQL file:', error.message)
    process.exit(1)
  }
}

// Get the SQL file path from command line arguments
const sqlFile = process.argv[2]
if (!sqlFile) {
  console.error('❌ Please provide a SQL file path')
  console.error('Usage: node run-sql-direct.js <path-to-sql-file>')
  process.exit(1)
}

runSqlFile(sqlFile)
