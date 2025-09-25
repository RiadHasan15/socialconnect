-- KYC/KYB documents table for creator verification
CREATE TABLE IF NOT EXISTS public.kyc_documents (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  creator_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  document_type VARCHAR(50) NOT NULL, -- 'identity', 'address_proof', 'business_registration', 'tax_document'
  file_name VARCHAR(255) NOT NULL,
  file_size BIGINT,
  mime_type VARCHAR(100),
  upload_url TEXT, -- Supabase Storage URL or external URL
  status VARCHAR(20) DEFAULT 'pending', -- 'pending', 'approved', 'rejected', 'expired'
  rejection_reason TEXT,
  reviewed_by UUID REFERENCES public.profiles(id),
  reviewed_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Metadata for additional info
  metadata JSONB DEFAULT '{}'::jsonb
);

-- Creator verification status table
CREATE TABLE IF NOT EXISTS public.creator_verification (
  creator_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  verification_status VARCHAR(20) DEFAULT 'unverified', -- 'unverified', 'pending', 'verified', 'rejected'
  verification_level VARCHAR(20) DEFAULT 'none', -- 'none', 'basic', 'enhanced'
  required_documents TEXT[] DEFAULT ARRAY['identity', 'address_proof'],
  submitted_documents TEXT[] DEFAULT ARRAY[]::TEXT[],
  approved_documents TEXT[] DEFAULT ARRAY[]::TEXT[],
  can_receive_payouts BOOLEAN DEFAULT FALSE,
  verification_notes TEXT,
  verified_by UUID REFERENCES public.profiles(id),
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_kyc_documents_creator_id ON public.kyc_documents(creator_id);
CREATE INDEX IF NOT EXISTS idx_kyc_documents_status ON public.kyc_documents(status);
CREATE INDEX IF NOT EXISTS idx_creator_verification_status ON public.creator_verification(verification_status);

-- RLS policies
ALTER TABLE public.kyc_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.creator_verification ENABLE ROW LEVEL SECURITY;

-- Creators can manage their own KYC documents
CREATE POLICY "Creators can manage own KYC documents" ON public.kyc_documents
  FOR ALL USING (auth.uid() = creator_id);

-- Admins can manage all KYC documents
CREATE POLICY "Admins can manage all KYC documents" ON public.kyc_documents
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND is_admin = true
    )
  );

-- Creators can read their own verification status
CREATE POLICY "Creators can read own verification status" ON public.creator_verification
  FOR SELECT USING (auth.uid() = creator_id);

-- Admins can manage all verification statuses
CREATE POLICY "Admins can manage all verification statuses" ON public.creator_verification
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND is_admin = true
    )
  );

-- Trigger to update updated_at
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_kyc_documents_updated_at 
  BEFORE UPDATE ON public.kyc_documents 
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_creator_verification_updated_at 
  BEFORE UPDATE ON public.creator_verification 
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Function to check if creator can receive payouts
CREATE OR REPLACE FUNCTION public.can_creator_receive_payout(p_creator_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
  verification_record RECORD;
BEGIN
  SELECT * INTO verification_record 
  FROM public.creator_verification 
  WHERE creator_id = p_creator_id;
  
  -- If no verification record exists, create one
  IF NOT FOUND THEN
    INSERT INTO public.creator_verification (creator_id) 
    VALUES (p_creator_id);
    RETURN FALSE;
  END IF;
  
  -- Check if verification is complete and approved
  RETURN verification_record.can_receive_payouts = TRUE 
    AND verification_record.verification_status = 'verified';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION public.can_creator_receive_payout(UUID) TO authenticated;

SELECT 'KYC tables and policies created' AS status;
