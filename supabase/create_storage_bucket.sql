-- Create storage bucket for Rate My Fit images
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'rate-my-fit-images',
  'rate-my-fit-images',
  true,
  5242880, -- 5MB limit
  ARRAY['image/jpeg', 'image/png', 'image/gif', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

-- Create RLS policies for the storage bucket
CREATE POLICY "Public can view rate-my-fit images" ON storage.objects
FOR SELECT USING (bucket_id = 'rate-my-fit-images');

CREATE POLICY "Authenticated users can upload rate-my-fit images" ON storage.objects
FOR INSERT WITH CHECK (
  bucket_id = 'rate-my-fit-images' 
  AND auth.role() = 'authenticated'
);

CREATE POLICY "Authenticated users can update rate-my-fit images" ON storage.objects
FOR UPDATE USING (
  bucket_id = 'rate-my-fit-images' 
  AND auth.role() = 'authenticated'
);

CREATE POLICY "Authenticated users can delete rate-my-fit images" ON storage.objects
FOR DELETE USING (
  bucket_id = 'rate-my-fit-images' 
  AND auth.role() = 'authenticated'
);
