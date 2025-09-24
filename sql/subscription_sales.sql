-- Subscription sales & discounts
-- NOTE: Run manually. Creates sales table and simple RLS scaffolding.

CREATE TABLE IF NOT EXISTS subscription_sales (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  creator_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  discount_percent NUMERIC(5,2) NOT NULL CHECK (discount_percent > 0 AND discount_percent <= 100),
  start_at TIMESTAMPTZ NOT NULL,
  end_at TIMESTAMPTZ NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE subscription_sales ENABLE ROW LEVEL SECURITY;

-- RLS: creator can manage own sales; everyone can read active ones
DROP POLICY IF EXISTS "sales_select_public_active" ON subscription_sales;
CREATE POLICY "sales_select_public_active" ON subscription_sales
  FOR SELECT USING (is_active = true AND now() BETWEEN start_at AND end_at);

DROP POLICY IF EXISTS "sales_select_owner" ON subscription_sales;
CREATE POLICY "sales_select_owner" ON subscription_sales
  FOR SELECT USING (auth.uid() = creator_id);

DROP POLICY IF EXISTS "sales_insert_owner" ON subscription_sales;
CREATE POLICY "sales_insert_owner" ON subscription_sales
  FOR INSERT WITH CHECK (auth.uid() = creator_id);

DROP POLICY IF EXISTS "sales_update_owner" ON subscription_sales;
CREATE POLICY "sales_update_owner" ON subscription_sales
  FOR UPDATE USING (auth.uid() = creator_id);

DROP POLICY IF EXISTS "sales_delete_owner" ON subscription_sales;
CREATE POLICY "sales_delete_owner" ON subscription_sales
  FOR DELETE USING (auth.uid() = creator_id);

CREATE INDEX IF NOT EXISTS idx_subscription_sales_creator ON subscription_sales(creator_id);
CREATE INDEX IF NOT EXISTS idx_subscription_sales_active ON subscription_sales(is_active, start_at, end_at);


