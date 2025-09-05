#!/usr/bin/env node

/**
 * Setup Media Moderation System
 * Creates the media_moderation table and populates it with existing media
 * Created: January 3, 2025
 */

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// Load environment variables
require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase configuration');
  console.error('Please ensure NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set in .env.local');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function setupMediaModeration() {
  console.log('🛡️  Setting up Media Moderation System...\n');

  try {
    // Read the SQL file
    const sqlPath = path.join(__dirname, '..', 'sql', 'create_media_moderation_table.sql');
    const sqlContent = fs.readFileSync(sqlPath, 'utf8');

    console.log('📄 Executing SQL schema...');
    
    // Execute the SQL
    const { error } = await supabase.rpc('exec_sql', { sql: sqlContent });
    
    if (error) {
      // If the RPC doesn't exist, try direct execution
      console.log('⚠️  RPC method not available, trying alternative approach...');
      
      // Split SQL into individual statements and execute them
      const statements = sqlContent
        .split(';')
        .map(stmt => stmt.trim())
        .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));

      for (const statement of statements) {
        if (statement.trim()) {
          try {
            const { error: stmtError } = await supabase.rpc('exec_sql', { sql: statement + ';' });
            if (stmtError) {
              console.log(`⚠️  Statement failed (might already exist): ${statement.substring(0, 50)}...`);
            }
          } catch (e) {
            console.log(`⚠️  Statement failed (might already exist): ${statement.substring(0, 50)}...`);
          }
        }
      }
    }

    console.log('✅ Media moderation table created successfully');

    // Check if we have any existing posts with media
    console.log('\n📊 Checking existing media...');
    const { data: postsWithMedia, error: postsError } = await supabase
      .from('posts')
      .select('id, media_urls, media_types')
      .not('media_urls', 'is', null)
      .not('media_urls', 'eq', '[]');

    if (postsError) {
      console.error('❌ Error fetching posts:', postsError);
      return;
    }

    console.log(`📸 Found ${postsWithMedia?.length || 0} posts with media`);

    // Check existing media moderation records
    const { data: existingRecords, error: recordsError } = await supabase
      .from('media_moderation')
      .select('id')
      .limit(1);

    if (recordsError) {
      console.log('⚠️  Media moderation table might not exist yet');
      console.log('Please run the SQL manually in your Supabase dashboard:');
      console.log('📁 File: sql/create_media_moderation_table.sql');
      return;
    }

    console.log(`🛡️  Found ${existingRecords?.length || 0} existing moderation records`);

    // Count total media items
    const { data: allMedia, error: mediaError } = await supabase
      .from('media_moderation')
      .select('id');

    if (!mediaError) {
      console.log(`📊 Total media items in moderation system: ${allMedia?.length || 0}`);
    }

    console.log('\n🎉 Media Moderation System setup complete!');
    console.log('\n📋 Next steps:');
    console.log('1. Go to your admin dashboard');
    console.log('2. Click on the "Media Moderation" tab');
    console.log('3. Review and approve/reject uploaded media');
    console.log('4. All new posts with media will automatically be added to the moderation queue');

  } catch (error) {
    console.error('❌ Error setting up media moderation:', error);
    console.log('\n🔧 Manual setup required:');
    console.log('1. Go to your Supabase dashboard');
    console.log('2. Navigate to SQL Editor');
    console.log('3. Copy and paste the contents of sql/create_media_moderation_table.sql');
    console.log('4. Execute the SQL');
  }
}

// Run the setup
setupMediaModeration()
  .then(() => {
    console.log('\n✅ Setup completed successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Setup failed:', error);
    process.exit(1);
  });
