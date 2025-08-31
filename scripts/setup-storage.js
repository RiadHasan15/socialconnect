const { createClient } = require('@supabase/supabase-js');

// Load environment variables
require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing Supabase configuration');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function createStorageBuckets() {
  console.log('🗂️  Creating storage buckets...');
  
  const buckets = [
    {
      name: 'posts',
      options: {
        public: true,
        allowedMimeTypes: [
          'image/jpeg',
          'image/jpg', 
          'image/png',
          'image/webp',
          'image/gif',
          'video/mp4',
          'video/mov',
          'video/avi',
          'video/webm'
        ],
        fileSizeLimit: 50 * 1024 * 1024, // 50MB
      }
    },
    {
      name: 'avatars',
      options: {
        public: true,
        allowedMimeTypes: [
          'image/jpeg',
          'image/jpg',
          'image/png',
          'image/webp'
        ],
        fileSizeLimit: 5 * 1024 * 1024, // 5MB
      }
    },
    {
      name: 'banners',
      options: {
        public: true,
        allowedMimeTypes: [
          'image/jpeg',
          'image/jpg',
          'image/png',
          'image/webp'
        ],
        fileSizeLimit: 10 * 1024 * 1024, // 10MB
      }
    },
    {
      name: 'verification-docs',
      options: {
        public: false, // Private bucket for verification documents
        allowedMimeTypes: [
          'image/jpeg',
          'image/jpg',
          'image/png',
          'image/webp',
          'application/pdf'
        ],
        fileSizeLimit: 10 * 1024 * 1024, // 10MB
      }
    }
  ];
  
  for (const bucket of buckets) {
    console.log(`Creating bucket: ${bucket.name}`);
    
    const { data, error } = await supabase.storage.createBucket(bucket.name, bucket.options);
    
    if (error) {
      if (error.message.includes('already exists')) {
        console.log(`✅ Bucket ${bucket.name} already exists`);
      } else {
        console.error(`❌ Error creating bucket ${bucket.name}:`, error.message);
      }
    } else {
      console.log(`✅ Successfully created bucket: ${bucket.name}`);
    }
  }
  
  console.log('\n📋 Listing all buckets:');
  const { data: allBuckets, error: listError } = await supabase.storage.listBuckets();
  
  if (listError) {
    console.error('❌ Error listing buckets:', listError.message);
  } else {
    allBuckets.forEach(bucket => {
      console.log(`- ${bucket.name} (${bucket.public ? 'public' : 'private'})`);
    });
  }
  
  console.log('\n🎉 Storage bucket setup completed!');
  console.log('\n⚠️  Next steps:');
  console.log('1. Run the storage RLS policies fix in Supabase SQL Editor');
  console.log('2. Test image upload in your application');
}

async function testUpload() {
  console.log('\n🧪 Testing storage upload permissions...');
  
  // Create a simple test file
  const testContent = 'This is a test file for storage permissions';
  const testFile = new File([testContent], 'test.txt', { type: 'text/plain' });
  
  const { data, error } = await supabase.storage
    .from('posts')
    .upload('test/test.txt', testFile);
    
  if (error) {
    console.error('❌ Upload test failed:', error.message);
  } else {
    console.log('✅ Upload test successful:', data.path);
    
    // Clean up test file
    await supabase.storage.from('posts').remove(['test/test.txt']);
    console.log('🧹 Test file cleaned up');
  }
}

// Run the setup
createStorageBuckets()
  .then(() => testUpload())
  .catch(console.error);
