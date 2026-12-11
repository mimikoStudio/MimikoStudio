-- ============================================
-- Legacy instructions translated; unsafe script, do not run.
-- Legacy instructions translated; unsafe script, do not run.
-- ============================================

-- Legacy instructions translated; unsafe script, do not run.
SELECT
  CASE
    WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'product_images')
    THEN 'product_images table exists'
    ELSE 'product_images table does not exist'
  END AS table_check;

-- Legacy instructions translated; unsafe script, do not run.
SELECT
  column_name,
  data_type,
  character_maximum_length,
  is_nullable
FROM information_schema.columns
WHERE table_name = 'product_images'
ORDER BY ordinal_position;

-- Legacy instructions translated; unsafe script, do not run.
SELECT
  COUNT(*) AS total_images,
  COUNT(DISTINCT product_id) AS products_with_images
FROM product_images;

-- Legacy instructions translated; unsafe script, do not run.
SELECT
  relname AS table_name,
  relrowsecurity AS rls_enabled
FROM pg_class
WHERE relname = 'product_images';

-- Legacy instructions translated; unsafe script, do not run.
SELECT
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE tablename = 'product_images';

-- Legacy instructions translated; unsafe script, do not run.
ALTER TABLE product_images DISABLE ROW LEVEL SECURITY;

-- Legacy instructions translated; unsafe script, do not run.
ALTER TABLE product_images
ALTER COLUMN image_url TYPE TEXT;

-- Legacy instructions translated; unsafe script, do not run.
DROP POLICY IF EXISTS "Allow all operations on product_images" ON product_images;
CREATE POLICY "Allow all operations on product_images"
ON product_images
FOR ALL
USING (true)
WITH CHECK (true);

-- Legacy instructions translated; unsafe script, do not run.
SELECT
  'RLS is disabled' AS rls_status,
  (SELECT relrowsecurity FROM pg_class WHERE relname = 'product_images') AS rls_enabled;

-- Legacy instructions translated; unsafe script, do not run.
-- Legacy instructions translated; unsafe script, do not run.
/*
INSERT INTO product_images (product_id, image_url, alt_text, display_order)
VALUES (
  (SELECT id FROM products LIMIT 1),  -- Legacy instructions translated; unsafe script, do not run.
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',  -- Legacy instructions translated; unsafe script, do not run.
  'Test image',
  0
);

SELECT 'Test image insert succeeded' AS test_result;
*/

-- Legacy instructions translated; unsafe script, do not run.
SELECT
  'Repair complete; image upload may now work.' AS message,
  (SELECT COUNT(*) FROM product_images) AS current_image_count,
  (SELECT relrowsecurity FROM pg_class WHERE relname = 'product_images') AS rls_enabled;
