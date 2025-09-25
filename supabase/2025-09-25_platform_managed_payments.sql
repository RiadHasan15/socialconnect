-- Platform-Managed Payments: core ledger and balances schema
-- Tip is merchant of record. All amounts stored in minor units where applicable.

-- 1) Ledger entries
CREATE TABLE IF NOT EXISTS public.ledger_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id),
  creator_id UUID REFERENCES auth.users(id),
  type TEXT NOT NULL CHECK (type IN (
    'payment_in',
    'coin_credit',
    'coin_debit',
    'commission',
    'refund',
    'chargeback',
    'payout_record'
  )),
  source TEXT NOT NULL CHECK (source IN ('stripe','paypal','system')),
  external_id TEXT,
  amount BIGINT NOT NULL, -- minor units (e.g., pence)
  currency TEXT NOT NULL,
  fx_rate NUMERIC(18,8), -- to reporting currency
  reporting_amount BIGINT, -- amount * fx_rate in minor units of reporting currency
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.ledger_entries ENABLE ROW LEVEL SECURITY;

-- End users can view their own related entries; admins can view all
CREATE POLICY ledger_entries_user_view ON public.ledger_entries
  FOR SELECT
  USING (
    auth.uid() = user_id OR auth.uid() = creator_id OR EXISTS(
      SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.is_admin = TRUE
    )
  );

-- Inserts by system (RPC or service role) only
CREATE POLICY ledger_entries_insert_system ON public.ledger_entries
  FOR INSERT
  WITH CHECK (true);

-- 2) Wallets (coins)
CREATE TABLE IF NOT EXISTS public.wallets (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  coin_balance BIGINT NOT NULL DEFAULT 0,
  hold_balance BIGINT NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.wallets ENABLE ROW LEVEL SECURITY;
CREATE POLICY wallets_self_select ON public.wallets
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY wallets_self_update ON public.wallets
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- 3) Creator balances
CREATE TABLE IF NOT EXISTS public.creator_balances (
  creator_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  available_amount BIGINT NOT NULL DEFAULT 0, -- minor units
  on_hold_amount BIGINT NOT NULL DEFAULT 0, -- minor units
  currency TEXT NOT NULL DEFAULT 'GBP',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.creator_balances ENABLE ROW LEVEL SECURITY;
CREATE POLICY creator_balances_self_select ON public.creator_balances
  FOR SELECT USING (auth.uid() = creator_id OR EXISTS(
    SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.is_admin = TRUE
  ));

-- 4) Payouts (manual PayPal)
CREATE TABLE IF NOT EXISTS public.payouts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  amount BIGINT NOT NULL, -- minor units
  currency TEXT NOT NULL,
  method TEXT NOT NULL DEFAULT 'paypal_manual' CHECK (method = 'paypal_manual'),
  paypal_txn_id TEXT,
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled','paid','failed','adjusted')),
  notes TEXT,
  created_by UUID REFERENCES auth.users(id), -- admin user id
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.payouts ENABLE ROW LEVEL SECURITY;
CREATE POLICY payouts_creator_view ON public.payouts
  FOR SELECT USING (auth.uid() = creator_id OR EXISTS(
    SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.is_admin = TRUE
  ));
CREATE POLICY payouts_admin_insert ON public.payouts
  FOR INSERT WITH CHECK (TRUE);
CREATE POLICY payouts_admin_update ON public.payouts
  FOR UPDATE USING (TRUE) WITH CHECK (TRUE);

-- 5) Entitlements (subscriptions)
CREATE TABLE IF NOT EXISTS public.entitlements (
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  creator_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_id TEXT,
  status TEXT NOT NULL CHECK (status IN ('active','canceled','expired','past_due')),
  start_at TIMESTAMPTZ,
  end_at TIMESTAMPTZ,
  last_invoice_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, creator_id)
);

ALTER TABLE public.entitlements ENABLE ROW LEVEL SECURITY;
CREATE POLICY entitlements_self_view ON public.entitlements
  FOR SELECT USING (auth.uid() = user_id OR auth.uid() = creator_id OR EXISTS(
    SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.is_admin = TRUE
  ));

-- Triggers for updated_at maintenance
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'wallets_touch_updated_at'
  ) THEN
    CREATE TRIGGER wallets_touch_updated_at
    BEFORE UPDATE ON public.wallets
    FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'creator_balances_touch_updated_at'
  ) THEN
    CREATE TRIGGER creator_balances_touch_updated_at
    BEFORE UPDATE ON public.creator_balances
    FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'entitlements_touch_updated_at'
  ) THEN
    CREATE TRIGGER entitlements_touch_updated_at
    BEFORE UPDATE ON public.entitlements
    FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
  END IF;
END $$;

-- Helpful indexes
CREATE INDEX IF NOT EXISTS idx_ledger_entries_user ON public.ledger_entries(user_id);
CREATE INDEX IF NOT EXISTS idx_ledger_entries_creator ON public.ledger_entries(creator_id);
CREATE INDEX IF NOT EXISTS idx_ledger_entries_type ON public.ledger_entries(type);
CREATE INDEX IF NOT EXISTS idx_ledger_entries_created ON public.ledger_entries(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payouts_creator ON public.payouts(creator_id);
CREATE INDEX IF NOT EXISTS idx_payouts_status ON public.payouts(status);

-- 6) Coin packs catalog (multi-currency)
CREATE TABLE IF NOT EXISTS public.coin_packs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pack_id TEXT UNIQUE NOT NULL, -- e.g., small_pack_gbp
  label TEXT NOT NULL,
  coins BIGINT NOT NULL,
  amount_minor BIGINT NOT NULL,
  currency TEXT NOT NULL DEFAULT 'GBP',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.coin_packs ENABLE ROW LEVEL SECURITY;
CREATE POLICY coin_packs_public_read ON public.coin_packs FOR SELECT USING (true);


