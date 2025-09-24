-- Remove duplicate banners and prevent future duplicates

-- 1) Delete existing duplicate rows, keeping the earliest created
WITH ranked AS (
  SELECT id,
         ROW_NUMBER() OVER (
           PARTITION BY name, category
           ORDER BY created_at ASC NULLS LAST, id ASC
         ) AS rn
  FROM banner_templates
)
DELETE FROM banner_templates bt
USING ranked r
WHERE bt.id = r.id
  AND r.rn > 1;

-- 2) Create a unique index to prevent duplicates by (name, category)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes 
    WHERE schemaname = current_schema() 
      AND indexname = 'uniq_banner_templates_name_category'
  ) THEN
    CREATE UNIQUE INDEX uniq_banner_templates_name_category
      ON banner_templates (name, category);
  END IF;
END $$;


