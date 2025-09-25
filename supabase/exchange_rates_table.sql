-- Exchange rates table for multi-currency support
CREATE TABLE IF NOT EXISTS public.exchange_rates (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  from_currency VARCHAR(3) NOT NULL,
  to_currency VARCHAR(3) NOT NULL,
  rate DECIMAL(10, 6) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Unique constraint on currency pair (latest rate overwrites)
  UNIQUE(from_currency, to_currency)
);

-- Create index for fast lookups
CREATE INDEX IF NOT EXISTS idx_exchange_rates_currencies 
ON public.exchange_rates(from_currency, to_currency);

CREATE INDEX IF NOT EXISTS idx_exchange_rates_created_at 
ON public.exchange_rates(created_at DESC);

-- RLS policies
ALTER TABLE public.exchange_rates ENABLE ROW LEVEL SECURITY;

-- Allow admin users to manage exchange rates
CREATE POLICY "Admin can manage exchange rates" ON public.exchange_rates
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND is_admin = true
    )
  );

-- Allow authenticated users to read exchange rates
CREATE POLICY "Users can read exchange rates" ON public.exchange_rates
  FOR SELECT USING (auth.role() = 'authenticated');

-- Seed initial exchange rates
INSERT INTO public.exchange_rates (from_currency, to_currency, rate) VALUES
  ('USD', 'GBP', 0.79),
  ('EUR', 'GBP', 0.86),
  ('GBP', 'USD', 1.27),
  ('GBP', 'EUR', 1.16),
  ('USD', 'EUR', 0.91),
  ('EUR', 'USD', 1.10)
ON CONFLICT (from_currency, to_currency) DO UPDATE SET
  rate = EXCLUDED.rate,
  created_at = NOW();

SELECT 'Exchange rates table created and seeded' AS status;
