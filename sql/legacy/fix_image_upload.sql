-- ============================================
-- Legacy instructions translated; unsafe script, do not run.
-- Legacy instructions translated; unsafe script, do not run.
-- ============================================

-- Legacy instructions translated; unsafe script, do not run.
ALTER TABLE product_images DISABLE ROW LEVEL SECURITY;

-- Legacy instructions translated; unsafe script, do not run.
ALTER TABLE product_images
ALTER COLUMN image_url TYPE TEXT;

-- Legacy instructions translated; unsafe script, do not run.
SELECT
  '✅ product_images RLS disabled' AS status1,
  (SELECT COUNT(*) FROM product_images) AS total_images;

-- Legacy instructions translated; unsafe script, do not run.
SELECT
  column_name,
  data_type,
  character_maximum_length
FROM information_schema.columns
WHERE table_name = 'product_images'
ORDER BY ordinal_position;

-- Legacy instructions translated; unsafe script, do not run.
SELECT 'Repair complete; image upload may now work.' AS message;
