-- Create creator payouts table for tracking creator earnings and payouts
-- Run this in your Supabase SQL Editor

-- Drop the table if it exists to start fresh
DROP TABLE IF EXISTS public.creator_payouts CASCADE;

-- Create the creator_payouts table
CREATE TABLE public.creator_payouts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  amount DECIMAL(10,2) NOT NULL CHECK (amount > 0),
  currency VARCHAR(10) NOT NULL DEFAULT 'GBP',
  payment_method TEXT NOT NULL CHECK (payment_method IN ('bank_transfer', 'paypal', 'stripe')),
  payment_details JSONB DEFAULT '{}',
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'processed', 'failed', 'cancelled')),
  processed_at TIMESTAMPTZ,
  failure_reason TEXT,
  transaction_id TEXT, -- External payment processor transaction ID
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.creator_payouts ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Creators can view their own payouts" ON public.creator_payouts
  FOR SELECT USING (auth.uid() = creator_id);

CREATE POLICY "Admins can view all payouts" ON public.creator_payouts
  FOR SELECT USING (
    EXISTS(
      SELECT 1 FROM public.profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.is_admin = TRUE
    )
  );

CREATE POLICY "System can insert payouts" ON public.creator_payouts
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Admins can update payout status" ON public.creator_payouts
  FOR UPDATE USING (
    EXISTS(
      SELECT 1 FROM public.profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.is_admin = TRUE
    )
  );

-- Grant permissions
GRANT ALL ON public.creator_payouts TO authenticated;
GRANT SELECT ON public.creator_payouts TO anon;

-- Create indexes for better performance
CREATE INDEX idx_creator_payouts_creator_id ON public.creator_payouts(creator_id);
CREATE INDEX idx_creator_payouts_status ON public.creator_payouts(status);
CREATE INDEX idx_creator_payouts_created_at ON public.creator_payouts(created_at DESC);
CREATE INDEX idx_creator_payouts_processed_at ON public.creator_payouts(processed_at DESC);

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_creator_payouts_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for updated_at
CREATE TRIGGER creator_payouts_updated_at_trigger
    BEFORE UPDATE ON public.creator_payouts
    FOR EACH ROW
    EXECUTE FUNCTION update_creator_payouts_updated_at();

SELECT 'Creator payouts table created successfully!' as status;
