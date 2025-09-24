-- TipHighlights Storage Setup
-- NOTE: Do not auto-run. The user will execute this manually.

-- Create public storage bucket `tiphighlights` if it doesn't exist
-- (Use direct upsert into storage.buckets for compatibility across versions)
INSERT INTO storage.buckets (id, name, public)
VALUES ('tiphighlights', 'tiphighlights', true)
ON CONFLICT (id) DO UPDATE SET public = EXCLUDED.public, name = EXCLUDED.name;

-- Storage policies for `tiphighlights` bucket
-- Allow anyone to read (public highlights/media)
DROP POLICY IF EXISTS "Public read tiphighlights" ON storage.objects;
CREATE POLICY "Public read tiphighlights" ON storage.objects
  FOR SELECT TO public
  USING (bucket_id = 'tiphighlights');

-- Allow authenticated users to upload to their own folder: <user_id>/...
DROP POLICY IF EXISTS "Users can upload tiphighlights" ON storage.objects;
CREATE POLICY "Users can upload tiphighlights" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'tiphighlights'
    AND auth.uid() IS NOT NULL
    AND (name LIKE auth.uid()::text || '/%')
  );

-- Allow owners to update their own files
DROP POLICY IF EXISTS "Users can update own tiphighlights" ON storage.objects;
CREATE POLICY "Users can update own tiphighlights" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'tiphighlights'
    AND auth.uid() IS NOT NULL
    AND (name LIKE auth.uid()::text || '/%')
  )
  WITH CHECK (
    bucket_id = 'tiphighlights'
    AND auth.uid() IS NOT NULL
    AND (name LIKE auth.uid()::text || '/%')
  );

-- Allow owners to delete their own files
DROP POLICY IF EXISTS "Users can delete own tiphighlights" ON storage.objects;
CREATE POLICY "Users can delete own tiphighlights" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'tiphighlights'
    AND auth.uid() IS NOT NULL
    AND (name LIKE auth.uid()::text || '/%')
  );


