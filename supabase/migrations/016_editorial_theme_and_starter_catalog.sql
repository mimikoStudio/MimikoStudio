INSERT INTO public.profiles AS current_profile (id, full_name, email, role)
SELECT
  users.id,
  COALESCE(users.raw_user_meta_data->>'full_name', ''),
  COALESCE(users.email, ''),
  'customer'
FROM auth.users AS users
ON CONFLICT (id) DO UPDATE
SET email = EXCLUDED.email,
    full_name = CASE
      WHEN current_profile.full_name = '' THEN EXCLUDED.full_name
      ELSE current_profile.full_name
    END,
    updated_at = NOW();

UPDATE public.theme_presets
SET config = COALESCE(config, '{}'::jsonb) || jsonb_build_object(
  'primary_color', '#718574',
  'secondary_color', '#29362D',
  'accent_color', '#DDE6DC',
  'background_color', '#F7F6F0',
  'card_background_color', '#FCFBF7',
  'text_color', '#29362D',
  'heading_color', '#29362D',
  'muted_text_color', '#58665B',
  'border_color', '#D9DED5',
  'button_color', '#29362D',
  'button_hover_color', '#3B4A3F',
  'header_background_color', '#F7F6F0',
  'footer_background_color', '#EEF1EA',
  'text_inverse_color', '#F7F6F0',
  'button_text_color', '#F7F6F0',
  'font_heading', 'Cormorant Garamond',
  'font_body', 'DM Sans',
  'font_label', 'DM Sans',
  'home_design', 'editorial',
  'corner_style', 'soft',
  'border_radius', '0.75rem',
  'mode', 'light'
)
WHERE is_default = true;

INSERT INTO public.categories (name, slug, description, display_order)
VALUES
  ('Hand-Painted Clothing', 'clothing', 'Wearable fabric art, painted in small batches.', 1),
  ('Designer Bags', 'bags', 'Everyday bags with original hand-painted details.', 2),
  ('Home Decor', 'home-decor', 'Soft furnishings and one-of-a-kind home accents.', 3),
  ('Fashion Accessories', 'accessories', 'Small, considered accessories for everyday use.', 4)
ON CONFLICT (slug) DO NOTHING;

WITH starter_products (
  category_slug, name, slug, description, price, sale_price, stock_quantity,
  material, sizes, colors, is_featured, is_new_arrival
) AS (
  VALUES
    (
      'bags', 'Botanical Day Tote', 'starter-botanical-day-tote',
      'A sturdy cotton-canvas tote with a hand-painted botanical study. Starter listing: confirm materials, price, and imagery before publishing.',
      1290::numeric, NULL::numeric, 8,
      'Cotton canvas', ARRAY['One size']::text[], ARRAY['Natural']::text[], true, true
    ),
    (
      'clothing', 'Wildflower Silk Scarf', 'starter-wildflower-silk-scarf',
      'A lightweight scarf inspired by pressed garden flowers. Starter listing: confirm materials, price, and imagery before publishing.',
      1890::numeric, NULL::numeric, 6,
      'Silk blend', ARRAY['90 x 90 cm']::text[], ARRAY['Ivory', 'Sage']::text[], true, true
    ),
    (
      'clothing', 'Painted Indigo Jacket', 'starter-painted-indigo-jacket',
      'A relaxed denim layer finished with original hand-painted detailing. Starter listing: confirm materials, price, and imagery before publishing.',
      3490::numeric, NULL::numeric, 4,
      'Denim', ARRAY['S', 'M', 'L']::text[], ARRAY['Indigo']::text[], true, false
    ),
    (
      'home-decor', 'Meadow Cushion Cover', 'starter-meadow-cushion-cover',
      'A cotton cushion cover with a quiet, garden-inspired painted motif. Starter listing: confirm dimensions, price, and imagery before publishing.',
      990::numeric, NULL::numeric, 10,
      'Cotton', ARRAY['16 x 16 in']::text[], ARRAY['Ecru', 'Sage']::text[], false, true
    ),
    (
      'accessories', 'Garden Notes Pouch', 'starter-garden-notes-pouch',
      'A small lined pouch for everyday essentials, painted by hand in the studio. Starter listing: confirm materials, price, and imagery before publishing.',
      790::numeric, NULL::numeric, 12,
      'Cotton canvas', ARRAY['One size']::text[], ARRAY['Natural', 'Olive']::text[], false, true
    )
)
INSERT INTO public.products (
  category_id, name, slug, description, price, sale_price, stock_quantity,
  material, sizes, colors, is_featured, is_new_arrival, is_published
)
SELECT
  categories.id, starter_products.name, starter_products.slug, starter_products.description,
  starter_products.price, starter_products.sale_price, starter_products.stock_quantity,
  starter_products.material, starter_products.sizes, starter_products.colors,
  starter_products.is_featured, starter_products.is_new_arrival, false
FROM starter_products
JOIN public.categories AS categories ON categories.slug = starter_products.category_slug
ON CONFLICT (slug) DO NOTHING;
