CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'admin'
  );
$$;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'product-images',
  'product-images',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO UPDATE
SET public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "product_images_select" ON public.product_images;
DROP POLICY IF EXISTS "product_images_insert" ON public.product_images;
DROP POLICY IF EXISTS "product_images_update" ON public.product_images;
DROP POLICY IF EXISTS "product_images_delete" ON public.product_images;
DROP POLICY IF EXISTS "product_images_public_read" ON public.product_images;
DROP POLICY IF EXISTS "product_images_admin_insert" ON public.product_images;
DROP POLICY IF EXISTS "product_images_admin_update" ON public.product_images;
DROP POLICY IF EXISTS "product_images_admin_delete" ON public.product_images;

CREATE POLICY "product_images_public_read"
ON public.product_images FOR SELECT
USING (true);

CREATE POLICY "product_images_admin_insert"
ON public.product_images FOR INSERT
TO authenticated
WITH CHECK (public.is_admin());

CREATE POLICY "product_images_admin_update"
ON public.product_images FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

CREATE POLICY "product_images_admin_delete"
ON public.product_images FOR DELETE
TO authenticated
USING (public.is_admin());

DROP POLICY IF EXISTS "Public Access - Product Images" ON storage.objects;
DROP POLICY IF EXISTS "Admin Insert - Product Images" ON storage.objects;
DROP POLICY IF EXISTS "Admin Update - Product Images" ON storage.objects;
DROP POLICY IF EXISTS "Admin Delete - Product Images" ON storage.objects;
DROP POLICY IF EXISTS "product_images_storage_public_read" ON storage.objects;
DROP POLICY IF EXISTS "product_images_storage_admin_insert" ON storage.objects;
DROP POLICY IF EXISTS "product_images_storage_admin_update" ON storage.objects;
DROP POLICY IF EXISTS "product_images_storage_admin_delete" ON storage.objects;

CREATE POLICY "product_images_storage_public_read"
ON storage.objects FOR SELECT
USING (bucket_id = 'product-images');

CREATE POLICY "product_images_storage_admin_insert"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'product-images' AND public.is_admin());

CREATE POLICY "product_images_storage_admin_update"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'product-images' AND public.is_admin())
WITH CHECK (bucket_id = 'product-images' AND public.is_admin());

CREATE POLICY "product_images_storage_admin_delete"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'product-images' AND public.is_admin());
