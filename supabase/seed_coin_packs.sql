-- Seed coin pack SKUs (multi-currency ready). Safe to run multiple times.

INSERT INTO public.coin_packs (pack_id, label, coins, amount_minor, currency, is_active)
VALUES
  -- GBP Packs
  ('small_gbp',  '500 Coins',   500,  499,  'GBP', TRUE),
  ('medium_gbp', '1,200 Coins', 1200, 999,  'GBP', TRUE),
  ('large_gbp',  '2,500 Coins', 2500, 1999, 'GBP', TRUE),
  
  -- USD Packs
  ('small_usd',  '500 Coins',   500,  629,  'USD', TRUE),
  ('medium_usd', '1,200 Coins', 1200, 1259, 'USD', TRUE),
  ('large_usd',  '2,500 Coins', 2500, 2519, 'USD', TRUE),
  
  -- EUR Packs
  ('small_eur',  '500 Coins',   500,  579,  'EUR', TRUE),
  ('medium_eur', '1,200 Coins', 1200, 1159, 'EUR', TRUE),
  ('large_eur',  '2,500 Coins', 2500, 2319, 'EUR', TRUE)
ON CONFLICT (pack_id) DO UPDATE SET
  label = EXCLUDED.label,
  coins = EXCLUDED.coins,
  amount_minor = EXCLUDED.amount_minor,
  currency = EXCLUDED.currency,
  is_active = EXCLUDED.is_active;

-- Optionally add other currencies later, e.g.:
-- ('small_usd',  'Small Pack',  500,  499,  'USD', TRUE)

SELECT 'Coin packs seeded' AS status;


