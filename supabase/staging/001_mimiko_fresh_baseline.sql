-- Mimiko Studio fresh staging baseline.
-- Target: the new, empty staging project only. This is not a production migration.
-- Review this file before running it. It creates schema and policies but deletes no data.

BEGIN;

DO $preflight$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_type = 'BASE TABLE'
  ) THEN
    RAISE EXCEPTION 'Refusing to initialize: public tables already exist.';
  END IF;
END;
$preflight$;

CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  name_hi TEXT,
  name_gu TEXT,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  description_hi TEXT,
  description_gu TEXT,
  image_url TEXT NOT NULL DEFAULT '',
  icon TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  seo_title TEXT,
  seo_description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  name_hi TEXT,
  name_gu TEXT,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  description_hi TEXT,
  description_gu TEXT,
  price NUMERIC(12, 2) NOT NULL CHECK (price >= 0),
  sale_price NUMERIC(12, 2) CHECK (sale_price IS NULL OR (sale_price >= 0 AND sale_price <= price)),
  stock_quantity INTEGER NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
  material TEXT NOT NULL DEFAULT '',
  sizes TEXT[] NOT NULL DEFAULT '{}',
  colors TEXT[] NOT NULL DEFAULT '{}',
  sku TEXT UNIQUE,
  fabric_type TEXT,
  dimensions TEXT,
  pattern TEXT,
  customization_available BOOLEAN NOT NULL DEFAULT false,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  is_new_arrival BOOLEAN NOT NULL DEFAULT false,
  is_published BOOLEAN NOT NULL DEFAULT false,
  seo_title TEXT,
  seo_description TEXT,
  share_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.product_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  alt_text TEXT NOT NULL DEFAULT '',
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.inquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_number TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  product_category TEXT NOT NULL,
  product_type TEXT NOT NULL,
  fabric_preference TEXT NOT NULL DEFAULT '',
  preferred_colors TEXT NOT NULL DEFAULT '',
  design_style TEXT NOT NULL DEFAULT '',
  custom_text TEXT NOT NULL DEFAULT '',
  size TEXT NOT NULL DEFAULT '',
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  budget TEXT NOT NULL DEFAULT '',
  preferred_date DATE,
  reference_image_urls TEXT[] NOT NULL DEFAULT '{}',
  instructions TEXT NOT NULL DEFAULT '',
  quotation_amount NUMERIC(12, 2) CHECK (quotation_amount IS NULL OR quotation_amount >= 0),
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN (
    'new', 'under_review', 'quotation_sent', 'awaiting_customer_response',
    'approved', 'in_production', 'completed', 'rejected'
  )),
  admin_notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_number TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  appointment_type TEXT NOT NULL CHECK (appointment_type IN (
    'custom_design_consultation', 'wedding_festive_orders', 'bulk_order_discussion',
    'product_inquiry', 'general_consultation'
  )),
  appointment_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  project_description TEXT NOT NULL DEFAULT '',
  reference_image_urls TEXT[] NOT NULL DEFAULT '{}',
  communication_method TEXT NOT NULL DEFAULT 'whatsapp',
  status TEXT NOT NULL DEFAULT 'requested' CHECK (status IN (
    'requested', 'confirmed', 'rescheduled', 'cancelled', 'completed'
  )),
  admin_notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (end_time > start_time)
);

CREATE TABLE public.availability_slots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slot_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  is_available BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (end_time > start_time),
  UNIQUE (slot_date, start_time, end_time)
);

CREATE SEQUENCE public.order_number_seq START WITH 1;

CREATE TABLE public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT NOT NULL UNIQUE,
  idempotency_key UUID NOT NULL UNIQUE,
  customer_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  billing_address TEXT,
  shipping_address TEXT NOT NULL,
  subtotal NUMERIC(12, 2) NOT NULL CHECK (subtotal >= 0),
  shipping_fee NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (shipping_fee >= 0),
  discount_amount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
  total_amount NUMERIC(12, 2) NOT NULL CHECK (total_amount >= 0),
  payment_method TEXT NOT NULL DEFAULT 'COD',
  payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'failed', 'refunded')),
  order_status TEXT NOT NULL DEFAULT 'pending' CHECK (order_status IN (
    'pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'
  )),
  payment_reference TEXT NOT NULL DEFAULT '',
  tracking_number TEXT,
  tracking_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL,
  product_name_hi TEXT,
  product_name_gu TEXT,
  unit_price NUMERIC(12, 2) NOT NULL CHECK (unit_price >= 0),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  selected_options JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.wishlists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (customer_id, product_id)
);

CREATE TABLE public.reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  customer_name TEXT NOT NULL,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  review_text TEXT NOT NULL DEFAULT '',
  is_approved BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.site_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  setting_key TEXT NOT NULL UNIQUE,
  setting_value TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL DEFAULT '',
  notification_type TEXT NOT NULL DEFAULT 'info',
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.site_announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  notification_type TEXT NOT NULL DEFAULT 'info' CHECK (notification_type IN ('success', 'error', 'warning', 'info', 'promo')),
  title_en TEXT NOT NULL,
  title_hi TEXT,
  title_gu TEXT,
  message_en TEXT NOT NULL,
  message_hi TEXT,
  message_gu TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  expires_at TIMESTAMPTZ,
  target_audience TEXT NOT NULL DEFAULT 'all' CHECK (target_audience IN ('all', 'customers', 'admins')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.hero_banners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  subtitle TEXT,
  description TEXT,
  button_text TEXT,
  button_url TEXT,
  desktop_image_url TEXT NOT NULL,
  mobile_image_url TEXT,
  tablet_image_url TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  duration INTEGER NOT NULL DEFAULT 5000 CHECK (duration > 0),
  transition_type TEXT NOT NULL DEFAULT 'fade' CHECK (transition_type IN ('fade', 'slide', 'fade-slide')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  start_at TIMESTAMPTZ,
  end_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (end_at IS NULL OR start_at IS NULL OR end_at > start_at)
);

CREATE TABLE public.gallery_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  cover_image_url TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.gallery_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID NOT NULL REFERENCES public.gallery_categories(id) ON DELETE CASCADE,
  title TEXT,
  description TEXT,
  image_url TEXT NOT NULL,
  alt_text TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.collections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  name_hi TEXT,
  name_gu TEXT,
  slug TEXT NOT NULL UNIQUE,
  short_description TEXT,
  short_description_hi TEXT,
  short_description_gu TEXT,
  long_description TEXT,
  long_description_hi TEXT,
  long_description_gu TEXT,
  cover_image_url TEXT,
  background_image_url TEXT,
  button_text TEXT,
  button_url TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  start_at TIMESTAMPTZ,
  end_at TIMESTAMPTZ,
  seo_title TEXT,
  seo_description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (end_at IS NULL OR start_at IS NULL OR end_at > start_at)
);

CREATE TABLE public.product_collection_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  collection_id UUID NOT NULL REFERENCES public.collections(id) ON DELETE CASCADE,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (product_id, collection_id)
);

CREATE TABLE public.website_content_sections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  section_key TEXT NOT NULL UNIQUE,
  section_name TEXT NOT NULL,
  section_type TEXT NOT NULL CHECK (section_type IN ('hero', 'banner', 'notification', 'button', 'textbox')),
  content_en TEXT,
  content_hi TEXT,
  content_gu TEXT,
  image_url TEXT,
  button_label_en TEXT,
  button_label_hi TEXT,
  button_label_gu TEXT,
  button_url TEXT,
  is_visible BOOLEAN NOT NULL DEFAULT true,
  display_order INTEGER NOT NULL DEFAULT 0,
  config JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.business_profile (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  singleton BOOLEAN NOT NULL DEFAULT true UNIQUE CHECK (singleton),
  studio_name TEXT NOT NULL DEFAULT 'Mimiko Studio',
  logo_url TEXT,
  address TEXT,
  phone TEXT,
  email TEXT,
  website_url TEXT,
  tax_registration TEXT,
  invoice_footer_en TEXT,
  invoice_footer_hi TEXT,
  invoice_footer_gu TEXT,
  business_terms_en TEXT,
  business_terms_hi TEXT,
  business_terms_gu TEXT,
  default_currency TEXT NOT NULL DEFAULT 'INR',
  default_language TEXT NOT NULL DEFAULT 'en' CHECK (default_language IN ('en', 'hi', 'gu')),
  social_links JSONB NOT NULL DEFAULT '{}',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_number TEXT NOT NULL UNIQUE,
  order_id UUID NOT NULL UNIQUE REFERENCES public.orders(id) ON DELETE RESTRICT,
  customer_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  customer_phone TEXT,
  billing_address TEXT,
  shipping_address TEXT NOT NULL,
  items JSONB NOT NULL DEFAULT '[]',
  subtotal NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (subtotal >= 0),
  tax_amount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (tax_amount >= 0),
  discount_amount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
  shipping_charges NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (shipping_charges >= 0),
  total_amount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (total_amount >= 0),
  payment_method TEXT NOT NULL DEFAULT 'COD',
  payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'failed', 'refunded')),
  invoice_status TEXT NOT NULL DEFAULT 'draft' CHECK (invoice_status IN ('draft', 'issued', 'paid', 'cancelled')),
  notes TEXT,
  terms TEXT,
  language TEXT NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'hi', 'gu')),
  issued_date TIMESTAMPTZ NOT NULL DEFAULT now(),
  due_date TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.invoice_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  singleton BOOLEAN NOT NULL DEFAULT true UNIQUE CHECK (singleton),
  invoice_prefix TEXT NOT NULL DEFAULT 'INV',
  next_invoice_number INTEGER NOT NULL DEFAULT 1 CHECK (next_invoice_number > 0),
  default_tax_rate NUMERIC(5, 2) NOT NULL DEFAULT 0 CHECK (default_tax_rate BETWEEN 0 AND 100),
  default_shipping_charges NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (default_shipping_charges >= 0),
  default_payment_terms TEXT NOT NULL DEFAULT 'Net 7 days',
  default_notes TEXT,
  default_terms TEXT,
  default_language TEXT NOT NULL DEFAULT 'en' CHECK (default_language IN ('en', 'hi', 'gu')),
  company_name TEXT NOT NULL DEFAULT 'Mimiko Studio',
  company_address TEXT,
  company_phone TEXT,
  company_email TEXT,
  company_gst_number TEXT,
  company_logo_url TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.invoice_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  template_data JSONB NOT NULL DEFAULT '{}',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.invoice_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id UUID NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE RESTRICT,
  snapshot_data JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  is_finalized BOOLEAN NOT NULL DEFAULT false
);

CREATE TABLE public.sharing_audit (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type TEXT NOT NULL CHECK (entity_type IN ('product', 'invoice', 'collection')),
  entity_id UUID NOT NULL,
  share_type TEXT NOT NULL CHECK (share_type IN ('link', 'pdf', 'whatsapp', 'email', 'native')),
  shared_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.whatsapp_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  template_key TEXT NOT NULL UNIQUE,
  template_name TEXT NOT NULL,
  description TEXT,
  message_body TEXT NOT NULL,
  recipient_type TEXT NOT NULL DEFAULT 'CUSTOMER' CHECK (recipient_type IN ('CUSTOMER', 'ADMIN', 'BUSINESS', 'SALES', 'SUPPORT')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.whatsapp_message_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id UUID REFERENCES public.whatsapp_templates(id) ON DELETE SET NULL,
  recipient_type TEXT NOT NULL,
  recipient_phone TEXT NOT NULL,
  entity_type TEXT,
  entity_id TEXT,
  message_body TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'generated' CHECK (status IN ('generated', 'opened', 'sent', 'failed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by TEXT NOT NULL DEFAULT 'system'
);

CREATE TABLE public.theme_presets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  preset_type TEXT NOT NULL DEFAULT 'custom' CHECK (preset_type IN ('default', 'festival', 'seasonal', 'custom')),
  is_active BOOLEAN NOT NULL DEFAULT false,
  is_default BOOLEAN NOT NULL DEFAULT false,
  is_published BOOLEAN NOT NULL DEFAULT false,
  config JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.festival_campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  theme_preset_id UUID REFERENCES public.theme_presets(id) ON DELETE SET NULL,
  start_date TIMESTAMPTZ,
  end_date TIMESTAMPTZ,
  timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  priority INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'scheduled', 'active', 'expired')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (end_date IS NULL OR start_date IS NULL OR end_date > start_date)
);

CREATE TABLE public.campaign_banners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID REFERENCES public.festival_campaigns(id) ON DELETE CASCADE,
  title_en TEXT,
  title_hi TEXT,
  title_gu TEXT,
  subtitle_en TEXT,
  subtitle_hi TEXT,
  subtitle_gu TEXT,
  description_en TEXT,
  description_hi TEXT,
  description_gu TEXT,
  desktop_image_url TEXT,
  mobile_image_url TEXT,
  tablet_image_url TEXT,
  cta_text_en TEXT,
  cta_text_hi TEXT,
  cta_text_gu TEXT,
  cta_url TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.theme_revisions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  theme_preset_id UUID NOT NULL REFERENCES public.theme_presets(id) ON DELETE CASCADE,
  revision_number INTEGER NOT NULL CHECK (revision_number > 0),
  config JSONB NOT NULL,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  notes TEXT,
  UNIQUE (theme_preset_id, revision_number)
);

CREATE INDEX products_category_idx ON public.products(category_id);
CREATE INDEX products_published_idx ON public.products(is_published);
CREATE INDEX products_featured_idx ON public.products(is_featured);
CREATE INDEX product_images_product_order_idx ON public.product_images(product_id, display_order);
CREATE INDEX inquiries_status_created_idx ON public.inquiries(status, created_at DESC);
CREATE INDEX appointments_date_status_idx ON public.appointments(appointment_date, status);
CREATE INDEX orders_customer_created_idx ON public.orders(customer_id, created_at DESC);
CREATE INDEX orders_status_created_idx ON public.orders(order_status, created_at DESC);
CREATE INDEX order_items_order_idx ON public.order_items(order_id);
CREATE INDEX notifications_recipient_read_idx ON public.notifications(recipient_id, is_read);
CREATE INDEX site_announcements_active_expiry_idx ON public.site_announcements(is_active, expires_at);
CREATE INDEX hero_banners_active_order_idx ON public.hero_banners(is_active, display_order);
CREATE INDEX gallery_images_category_order_idx ON public.gallery_images(category_id, display_order);
CREATE INDEX collections_active_order_idx ON public.collections(is_active, display_order);
CREATE INDEX product_collection_product_idx ON public.product_collection_assignments(product_id);
CREATE INDEX product_collection_collection_idx ON public.product_collection_assignments(collection_id);
CREATE INDEX website_content_visible_order_idx ON public.website_content_sections(is_visible, display_order);
CREATE INDEX invoices_customer_issued_idx ON public.invoices(customer_id, issued_date DESC);
CREATE INDEX invoice_snapshots_order_idx ON public.invoice_snapshots(order_id);
CREATE INDEX whatsapp_logs_created_idx ON public.whatsapp_message_logs(created_at DESC);
CREATE INDEX campaigns_active_dates_idx ON public.festival_campaigns(is_active, status, start_date, end_date);
CREATE INDEX campaign_banners_campaign_order_idx ON public.campaign_banners(campaign_id, display_order);
CREATE INDEX theme_revisions_preset_revision_idx ON public.theme_revisions(theme_preset_id, revision_number DESC);
CREATE UNIQUE INDEX theme_presets_single_default_idx ON public.theme_presets(is_default) WHERE is_default;

CREATE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $function$
BEGIN
  NEW.updated_at := pg_catalog.now();
  RETURN NEW;
END;
$function$;

CREATE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles AS profile
    WHERE profile.id = auth.uid()
      AND profile.role = 'admin'
  );
$function$;

CREATE FUNCTION public.prevent_profile_role_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role THEN
    IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
      RAISE EXCEPTION 'Only a project administrator can change profile roles.';
    ELSIF auth.uid() IS NULL AND current_user NOT IN ('postgres', 'service_role') THEN
      RAISE EXCEPTION 'Role changes require trusted administrative access.';
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;

CREATE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''),
    COALESCE(NEW.email, ''),
    'customer'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$function$;

CREATE FUNCTION public.publish_theme_preset(p_theme_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Administrator access required.';
  END IF;

  UPDATE public.theme_presets
  SET is_default = false,
      is_active = false,
      updated_at = pg_catalog.now()
  WHERE is_default;

  UPDATE public.theme_presets
  SET is_default = true,
      is_active = true,
      is_published = true,
      updated_at = pg_catalog.now()
  WHERE id = p_theme_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Theme preset not found.';
  END IF;
END;
$function$;

CREATE FUNCTION public.create_guest_order(
  p_customer_name TEXT,
  p_customer_email TEXT,
  p_customer_phone TEXT,
  p_shipping_address TEXT,
  p_items JSONB,
  p_idempotency_key UUID,
  p_customer_id UUID DEFAULT NULL
)
RETURNS TABLE (
  order_id UUID,
  order_number TEXT,
  subtotal NUMERIC,
  shipping_fee NUMERIC,
  total_amount NUMERIC
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_item JSONB;
  v_product_id UUID;
  v_product_name TEXT;
  v_product_name_hi TEXT;
  v_product_name_gu TEXT;
  v_product_price NUMERIC(12, 2);
  v_sale_price NUMERIC(12, 2);
  v_stock_quantity INTEGER;
  v_requested_quantity INTEGER;
  v_unit_price NUMERIC(12, 2);
  v_subtotal NUMERIC(12, 2) := 0;
  v_base_shipping NUMERIC(12, 2) := 99;
  v_free_shipping_minimum NUMERIC(12, 2) := 1999;
  v_shipping_setting TEXT;
  v_free_shipping_setting TEXT;
  v_shipping_fee NUMERIC(12, 2);
  v_total_amount NUMERIC(12, 2);
  v_order_id UUID;
  v_order_number TEXT;
  v_existing_order RECORD;
  v_item_count INTEGER;
BEGIN
  IF p_idempotency_key IS NULL THEN
    RAISE EXCEPTION 'An idempotency key is required.';
  END IF;
  IF p_customer_name IS NULL OR pg_catalog.length(pg_catalog.btrim(p_customer_name)) NOT BETWEEN 1 AND 120 THEN
    RAISE EXCEPTION 'A valid customer name is required.';
  END IF;
  IF p_customer_email IS NULL OR pg_catalog.length(p_customer_email) > 254
     OR p_customer_email !~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$' THEN
    RAISE EXCEPTION 'A valid customer email is required.';
  END IF;
  IF p_customer_phone IS NULL OR pg_catalog.length(pg_catalog.btrim(p_customer_phone)) NOT BETWEEN 7 AND 32 THEN
    RAISE EXCEPTION 'A valid customer phone number is required.';
  END IF;
  IF p_shipping_address IS NULL OR pg_catalog.length(pg_catalog.btrim(p_shipping_address)) NOT BETWEEN 1 AND 1000 THEN
    RAISE EXCEPTION 'A valid shipping address is required.';
  END IF;
  IF p_customer_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM auth.users AS auth_user WHERE auth_user.id = p_customer_id
  ) THEN
    RAISE EXCEPTION 'Customer account not found.';
  END IF;
  IF p_items IS NULL OR pg_catalog.jsonb_typeof(p_items) <> 'array' THEN
    RAISE EXCEPTION 'Cart items must be an array.';
  END IF;

  SELECT pg_catalog.count(*)::INTEGER
  INTO v_item_count
  FROM pg_catalog.jsonb_array_elements(p_items);

  IF v_item_count < 1 OR v_item_count > 50 THEN
    RAISE EXCEPTION 'Cart must contain between 1 and 50 line items.';
  END IF;

  FOR v_item IN SELECT value FROM pg_catalog.jsonb_array_elements(p_items) AS item(value)
  LOOP
    IF pg_catalog.jsonb_typeof(v_item) <> 'object'
       OR COALESCE(v_item ->> 'product_id', '') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
       OR COALESCE(v_item ->> 'quantity', '') !~ '^[1-9][0-9]*$'
       OR (v_item ->> 'quantity')::INTEGER > 50 THEN
      RAISE EXCEPTION 'Cart contains an invalid product or quantity.';
    END IF;
    IF v_item ? 'selected_options'
       AND pg_catalog.jsonb_typeof(v_item -> 'selected_options') NOT IN ('object', 'null') THEN
      RAISE EXCEPTION 'Selected product options must be an object.';
    END IF;
  END LOOP;

  SELECT existing.id, existing.order_number, existing.subtotal,
         existing.shipping_fee, existing.total_amount
  INTO v_existing_order
  FROM public.orders AS existing
  WHERE existing.idempotency_key = p_idempotency_key;

  IF FOUND THEN
    RETURN QUERY SELECT
      v_existing_order.id,
      v_existing_order.order_number,
      v_existing_order.subtotal,
      v_existing_order.shipping_fee,
      v_existing_order.total_amount;
    RETURN;
  END IF;

  FOR v_product_id IN
    SELECT DISTINCT (item.value ->> 'product_id')::UUID
    FROM pg_catalog.jsonb_array_elements(p_items) AS item(value)
    ORDER BY 1
  LOOP
    SELECT product.name, product.name_hi, product.name_gu, product.price,
           product.sale_price, product.stock_quantity
    INTO v_product_name, v_product_name_hi, v_product_name_gu, v_product_price,
         v_sale_price, v_stock_quantity
    FROM public.products AS product
    WHERE product.id = v_product_id
      AND product.is_published
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'A cart product is no longer available.';
    END IF;

    SELECT pg_catalog.sum((item.value ->> 'quantity')::INTEGER)::INTEGER
    INTO v_requested_quantity
    FROM pg_catalog.jsonb_array_elements(p_items) AS item(value)
    WHERE (item.value ->> 'product_id')::UUID = v_product_id;

    IF v_stock_quantity < v_requested_quantity THEN
      RAISE EXCEPTION 'Insufficient stock for product %.', v_product_name;
    END IF;

    v_unit_price := CASE
      WHEN v_sale_price IS NOT NULL AND v_sale_price < v_product_price THEN v_sale_price
      ELSE v_product_price
    END;
    v_subtotal := v_subtotal + (v_unit_price * v_requested_quantity);
  END LOOP;

  SELECT setting_value INTO v_shipping_setting
  FROM public.site_settings
  WHERE setting_key = 'shipping_fee';
  IF FOUND THEN
    IF v_shipping_setting !~ '^[0-9]+([.][0-9]{1,2})?$' THEN
      RAISE EXCEPTION 'Configured shipping fee is invalid.';
    END IF;
    v_base_shipping := v_shipping_setting::NUMERIC(12, 2);
  END IF;

  SELECT setting_value INTO v_free_shipping_setting
  FROM public.site_settings
  WHERE setting_key = 'free_shipping_minimum';
  IF FOUND THEN
    IF v_free_shipping_setting !~ '^[0-9]+([.][0-9]{1,2})?$' THEN
      RAISE EXCEPTION 'Configured free-shipping minimum is invalid.';
    END IF;
    v_free_shipping_minimum := v_free_shipping_setting::NUMERIC(12, 2);
  END IF;

  v_shipping_fee := CASE
    WHEN v_subtotal >= v_free_shipping_minimum THEN 0
    ELSE v_base_shipping
  END;
  v_total_amount := v_subtotal + v_shipping_fee;
  v_order_number := 'ORD-' || pg_catalog.to_char(pg_catalog.clock_timestamp(), 'YYYYMMDD') ||
    '-' || pg_catalog.lpad(pg_catalog.nextval('public.order_number_seq')::TEXT, 6, '0');

  INSERT INTO public.orders (
    order_number, idempotency_key, customer_id, customer_name, email, phone,
    shipping_address, subtotal, shipping_fee, discount_amount, total_amount,
    payment_status, order_status
  )
  VALUES (
    v_order_number, p_idempotency_key, p_customer_id, pg_catalog.btrim(p_customer_name),
    pg_catalog.lower(pg_catalog.btrim(p_customer_email)), pg_catalog.btrim(p_customer_phone),
    pg_catalog.btrim(p_shipping_address), v_subtotal, v_shipping_fee, 0,
    v_total_amount, 'pending', 'pending'
  )
  ON CONFLICT (idempotency_key) DO NOTHING
  RETURNING id INTO v_order_id;

  IF v_order_id IS NULL THEN
    SELECT existing.id, existing.order_number, existing.subtotal,
           existing.shipping_fee, existing.total_amount
    INTO v_existing_order
    FROM public.orders AS existing
    WHERE existing.idempotency_key = p_idempotency_key;

    RETURN QUERY SELECT
      v_existing_order.id,
      v_existing_order.order_number,
      v_existing_order.subtotal,
      v_existing_order.shipping_fee,
      v_existing_order.total_amount;
    RETURN;
  END IF;

  FOR v_item IN SELECT value FROM pg_catalog.jsonb_array_elements(p_items) AS item(value)
  LOOP
    v_product_id := (v_item ->> 'product_id')::UUID;

    SELECT product.name, product.name_hi, product.name_gu, product.price, product.sale_price
    INTO v_product_name, v_product_name_hi, v_product_name_gu, v_product_price, v_sale_price
    FROM public.products AS product
    WHERE product.id = v_product_id;

    v_unit_price := CASE
      WHEN v_sale_price IS NOT NULL AND v_sale_price < v_product_price THEN v_sale_price
      ELSE v_product_price
    END;

    INSERT INTO public.order_items (
      order_id, product_id, product_name, product_name_hi, product_name_gu,
      unit_price, quantity, selected_options
    )
    VALUES (
      v_order_id, v_product_id, v_product_name, v_product_name_hi, v_product_name_gu,
      v_unit_price, (v_item ->> 'quantity')::INTEGER,
      CASE
        WHEN pg_catalog.jsonb_typeof(v_item -> 'selected_options') = 'object'
          THEN v_item -> 'selected_options'
        ELSE '{}'::JSONB
      END
    );
  END LOOP;

  UPDATE public.products AS product
  SET stock_quantity = product.stock_quantity - quantities.quantity,
      updated_at = pg_catalog.now()
  FROM (
    SELECT (item.value ->> 'product_id')::UUID AS product_id,
           pg_catalog.sum((item.value ->> 'quantity')::INTEGER)::INTEGER AS quantity
    FROM pg_catalog.jsonb_array_elements(p_items) AS item(value)
    GROUP BY (item.value ->> 'product_id')::UUID
  ) AS quantities
  WHERE product.id = quantities.product_id;

  RETURN QUERY SELECT v_order_id, v_order_number, v_subtotal, v_shipping_fee, v_total_amount;
END;
$function$;

CREATE TRIGGER profiles_prevent_role_change
BEFORE UPDATE OF role ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.prevent_profile_role_change();

CREATE TRIGGER auth_user_create_profile
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

DO $updated_at_triggers$
DECLARE
  table_name TEXT;
BEGIN
  FOREACH table_name IN ARRAY ARRAY[
    'profiles', 'categories', 'products', 'inquiries', 'appointments',
    'availability_slots', 'orders', 'reviews', 'site_settings', 'site_announcements',
    'hero_banners', 'gallery_categories', 'gallery_images', 'collections',
    'website_content_sections', 'business_profile', 'invoices', 'invoice_settings',
    'invoice_templates', 'whatsapp_templates', 'theme_presets', 'festival_campaigns',
    'campaign_banners'
  ]
  LOOP
    EXECUTE pg_catalog.format(
      'CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at()',
      table_name
    );
  END LOOP;
END;
$updated_at_triggers$;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.availability_slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wishlists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hero_banners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gallery_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gallery_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_collection_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.website_content_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_profile ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoice_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoice_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoice_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sharing_audit ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.whatsapp_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.whatsapp_message_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.theme_presets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.festival_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaign_banners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.theme_revisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

CREATE POLICY profiles_read_self_or_admin ON public.profiles
FOR SELECT TO authenticated
USING (id = auth.uid() OR public.is_admin());

CREATE POLICY profiles_update_self_or_admin ON public.profiles
FOR UPDATE TO authenticated
USING (id = auth.uid() OR public.is_admin())
WITH CHECK (id = auth.uid() OR public.is_admin());

CREATE POLICY categories_public_read ON public.categories
FOR SELECT TO anon, authenticated USING (is_active);
CREATE POLICY categories_admin_manage ON public.categories
FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY products_public_read ON public.products
FOR SELECT TO anon, authenticated USING (is_published);
CREATE POLICY products_admin_manage ON public.products
FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY product_images_published_read ON public.product_images
FOR SELECT TO anon, authenticated
USING (EXISTS (
  SELECT 1 FROM public.products AS product
  WHERE product.id = product_images.product_id AND product.is_published
));
CREATE POLICY product_images_admin_manage ON public.product_images
FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY inquiries_guest_create ON public.inquiries
FOR INSERT TO anon, authenticated
WITH CHECK (status = 'new' AND admin_notes = '' AND quotation_amount IS NULL);
CREATE POLICY inquiries_admin_manage ON public.inquiries
FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY appointments_guest_create ON public.appointments
FOR INSERT TO anon, authenticated
WITH CHECK (status = 'requested' AND admin_notes = '');
CREATE POLICY appointments_admin_manage ON public.appointments
FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY availability_public_read ON public.availability_slots
FOR SELECT TO anon, authenticated USING (is_available);
CREATE POLICY availability_admin_manage ON public.availability_slots
FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY orders_customer_read ON public.orders
FOR SELECT TO authenticated USING (customer_id = auth.uid() OR public.is_admin());
CREATE POLICY orders_admin_manage ON public.orders
FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY order_items_owner_read ON public.order_items
FOR SELECT TO authenticated
USING (EXISTS (
  SELECT 1 FROM public.orders AS customer_order
  WHERE customer_order.id = order_items.order_id
    AND (customer_order.customer_id = auth.uid() OR public.is_admin())
));
CREATE POLICY order_items_admin_manage ON public.order_items
FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY wishlists_owner_manage ON public.wishlists
FOR ALL TO authenticated
USING (customer_id = auth.uid())
WITH CHECK (customer_id = auth.uid());

CREATE POLICY reviews_approved_read ON public.reviews
FOR SELECT TO anon, authenticated USING (is_approved);
CREATE POLICY reviews_customer_create ON public.reviews
FOR INSERT TO authenticated WITH CHECK (
  customer_id = auth.uid() AND NOT is_approved
);
CREATE POLICY reviews_admin_manage ON public.reviews
FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY site_settings_public_read ON public.site_settings
FOR SELECT TO anon, authenticated
USING (setting_key IN (
  'site_name', 'site_tagline', 'logo_url', 'favicon_url', 'light_logo_url',
  'dark_logo_url', 'footer_logo_url', 'social_share_image_url',
  'primary_color', 'secondary_color', 'accent_color', 'background_color',
  'card_background_color', 'text_color', 'heading_color', 'muted_text_color',
  'border_color', 'button_color', 'button_hover_color', 'header_background_color',
  'footer_background_color', 'font_heading', 'font_body', 'font_button',
  'font_size_base', 'heading_weight', 'body_weight', 'letter_spacing',
  'business_name', 'phone', 'whatsapp', 'email', 'address', 'google_maps_url',
  'business_hours', 'enable_contact_form', 'enable_whatsapp_button',
  'instagram_url', 'instagram_handle', 'facebook_url', 'youtube_url',
  'pinterest_url', 'twitter_url', 'linkedin_url', 'currency', 'shipping_fee',
  'free_shipping_minimum', 'enable_inquiries', 'enable_booking',
  'inquiry_success_message', 'booking_success_message', 'default_inquiry_status',
  'booking_notice', 'footer_about_text', 'copyright_text',
  'show_footer_quick_links', 'show_footer_social', 'show_footer_contact',
  'enable_sticky_header', 'show_search', 'show_wishlist', 'show_cart', 'show_login',
  'hero_title', 'hero_subtitle', 'hero_description', 'hero_image_url',
  'hero_background_url', 'hero_primary_button_text', 'hero_primary_button_link',
  'hero_secondary_button_text', 'hero_secondary_button_link', 'show_hero_section',
  'whatsapp_settings'
));
CREATE POLICY site_settings_admin_manage ON public.site_settings
FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY notifications_owner_read ON public.notifications
FOR SELECT TO authenticated USING (recipient_id = auth.uid() OR public.is_admin());
CREATE POLICY notifications_owner_update ON public.notifications
FOR UPDATE TO authenticated
USING (recipient_id = auth.uid() OR public.is_admin())
WITH CHECK (recipient_id = auth.uid() OR public.is_admin());
CREATE POLICY notifications_admin_manage ON public.notifications
FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY site_announcements_public_read ON public.site_announcements
FOR SELECT TO anon, authenticated
USING (
  is_active
  AND target_audience = 'all'
  AND (expires_at IS NULL OR expires_at > now())
);
CREATE POLICY site_announcements_customer_read ON public.site_announcements
FOR SELECT TO authenticated
USING (
  is_active
  AND target_audience IN ('all', 'customers')
  AND (expires_at IS NULL OR expires_at > now())
);
CREATE POLICY site_announcements_admin_manage ON public.site_announcements
FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY hero_banners_public_read ON public.hero_banners
FOR SELECT TO anon, authenticated
USING (
  is_active
  AND (start_at IS NULL OR start_at <= now())
  AND (end_at IS NULL OR end_at >= now())
);
CREATE POLICY hero_banners_admin_manage ON public.hero_banners
FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY gallery_categories_public_read ON public.gallery_categories
FOR SELECT TO anon, authenticated USING (is_active);
CREATE POLICY gallery_categories_admin_manage ON public.gallery_categories
FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY gallery_images_public_read ON public.gallery_images
FOR SELECT TO anon, authenticated
USING (is_active AND EXISTS (
  SELECT 1 FROM public.gallery_categories AS category
  WHERE category.id = gallery_images.category_id AND category.is_active
));
CREATE POLICY gallery_images_admin_manage ON public.gallery_images
FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY collections_public_read ON public.collections
FOR SELECT TO anon, authenticated
USING (
  is_active
  AND (start_at IS NULL OR start_at <= now())
  AND (end_at IS NULL OR end_at >= now())
);
CREATE POLICY collections_admin_manage ON public.collections
FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY product_collection_public_read ON public.product_collection_assignments
FOR SELECT TO anon, authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.products AS product
    WHERE product.id = product_collection_assignments.product_id AND product.is_published
  )
  AND EXISTS (
    SELECT 1 FROM public.collections AS collection
    WHERE collection.id = product_collection_assignments.collection_id
      AND collection.is_active
      AND (collection.start_at IS NULL OR collection.start_at <= now())
      AND (collection.end_at IS NULL OR collection.end_at >= now())
  )
);
CREATE POLICY product_collection_admin_manage ON public.product_collection_assignments
FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY website_content_public_read ON public.website_content_sections
FOR SELECT TO anon, authenticated USING (is_visible);
CREATE POLICY website_content_admin_manage ON public.website_content_sections
FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY business_profile_admin_manage ON public.business_profile
FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY invoices_customer_read ON public.invoices
FOR SELECT TO authenticated USING (customer_id = auth.uid() OR public.is_admin());
CREATE POLICY invoices_admin_manage ON public.invoices
FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY invoice_settings_admin_manage ON public.invoice_settings
FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY invoice_templates_admin_manage ON public.invoice_templates
FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY invoice_snapshots_admin_manage ON public.invoice_snapshots
FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY sharing_audit_admin_manage ON public.sharing_audit
FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY whatsapp_templates_public_read ON public.whatsapp_templates
FOR SELECT TO anon, authenticated USING (is_active AND recipient_type <> 'ADMIN');
CREATE POLICY whatsapp_templates_admin_manage ON public.whatsapp_templates
FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY whatsapp_logs_admin_manage ON public.whatsapp_message_logs
FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY theme_presets_published_read ON public.theme_presets
FOR SELECT TO anon, authenticated
USING (
  is_published
  AND (
    is_default
    OR EXISTS (
      SELECT 1
      FROM public.festival_campaigns AS campaign
      WHERE campaign.theme_preset_id = theme_presets.id
        AND campaign.is_active
        AND campaign.status = 'active'
        AND (campaign.start_date IS NULL OR campaign.start_date <= now())
        AND (campaign.end_date IS NULL OR campaign.end_date >= now())
    )
  )
);
CREATE POLICY theme_presets_admin_manage ON public.theme_presets
FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY festival_campaigns_active_read ON public.festival_campaigns
FOR SELECT TO anon, authenticated
USING (
  is_active
  AND status = 'active'
  AND (start_date IS NULL OR start_date <= now())
  AND (end_date IS NULL OR end_date >= now())
);
CREATE POLICY festival_campaigns_admin_manage ON public.festival_campaigns
FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY campaign_banners_active_read ON public.campaign_banners
FOR SELECT TO anon, authenticated
USING (
  is_active
  AND EXISTS (
    SELECT 1 FROM public.festival_campaigns AS campaign
    WHERE campaign.id = campaign_banners.campaign_id
      AND campaign.is_active
      AND campaign.status = 'active'
      AND (campaign.start_date IS NULL OR campaign.start_date <= now())
      AND (campaign.end_date IS NULL OR campaign.end_date >= now())
  )
);
CREATE POLICY campaign_banners_admin_manage ON public.campaign_banners
FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY theme_revisions_admin_manage ON public.theme_revisions
FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

REVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC, anon, authenticated;
REVOKE ALL ON SEQUENCE public.order_number_seq FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.set_updated_at() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.prevent_profile_role_change() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.publish_theme_preset(UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.create_guest_order(TEXT, TEXT, TEXT, TEXT, JSONB, UUID, UUID) FROM PUBLIC, anon, authenticated;

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT SELECT ON
  public.categories, public.products, public.product_images, public.availability_slots,
  public.reviews, public.collections,
  public.product_collection_assignments, public.hero_banners, public.gallery_categories,
  public.gallery_images, public.website_content_sections, public.site_announcements,
  public.site_settings, public.theme_presets, public.festival_campaigns,
  public.campaign_banners, public.whatsapp_templates
TO anon, authenticated;
GRANT INSERT ON public.inquiries, public.appointments TO anon, authenticated;
GRANT SELECT ON
  public.profiles, public.inquiries, public.appointments, public.availability_slots,
  public.orders, public.order_items, public.wishlists, public.reviews, public.notifications,
  public.business_profile, public.invoices, public.invoice_settings,
  public.invoice_templates, public.invoice_snapshots, public.sharing_audit,
  public.whatsapp_message_logs, public.theme_revisions
TO authenticated;
GRANT INSERT, UPDATE, DELETE ON
  public.categories, public.products, public.product_images, public.inquiries,
  public.appointments, public.availability_slots, public.orders, public.order_items,
  public.wishlists, public.reviews, public.site_settings,
  public.site_announcements, public.hero_banners, public.gallery_categories,
  public.gallery_images, public.collections, public.product_collection_assignments,
  public.website_content_sections, public.business_profile, public.invoices,
  public.invoice_settings, public.invoice_templates, public.invoice_snapshots,
  public.sharing_audit, public.whatsapp_templates, public.whatsapp_message_logs,
  public.theme_presets, public.festival_campaigns, public.campaign_banners,
  public.theme_revisions
TO authenticated;
GRANT UPDATE (full_name, email, phone) ON public.profiles TO authenticated;
GRANT UPDATE (is_read) ON public.notifications TO authenticated;
GRANT USAGE, SELECT ON SEQUENCE public.order_number_seq TO service_role;
GRANT SELECT, INSERT, UPDATE ON public.products, public.orders, public.order_items, public.site_settings TO service_role;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.publish_theme_preset(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_guest_order(TEXT, TEXT, TEXT, TEXT, JSONB, UUID, UUID) TO service_role;

INSERT INTO public.site_settings (setting_key, setting_value) VALUES
  ('site_name', 'Mimiko Studio'),
  ('site_tagline', 'Paint, Create, Be You'),
  ('whatsapp', '+917874291924'),
  ('whatsapp_number', '+917874291924'),
  ('instagram_handle', '@mimiko.studio24'),
  ('instagram_url', 'https://www.instagram.com/mimiko.studio24/'),
  ('currency', 'INR'),
  ('shipping_fee', '99'),
  ('free_shipping_minimum', '1999')
ON CONFLICT (setting_key) DO NOTHING;

INSERT INTO public.categories (name, slug, description, display_order, is_active) VALUES
  ('Hand-Painted Clothing', 'clothing', 'Hand-painted clothing and wearable art.', 1, true),
  ('Designer Bags', 'bags', 'Hand-painted bags and fabric accessories.', 2, true),
  ('Home Decor', 'home-decor', 'Hand-painted pieces for the home.', 3, true),
  ('Fashion Accessories', 'accessories', 'Wearable hand-painted accessories.', 4, true),
  ('Personalized Gifts', 'gifts', 'Custom, hand-painted gifts.', 5, true),
  ('Small Handmade Creations', 'small-creations', 'Small-batch handmade art pieces.', 6, true);

INSERT INTO public.business_profile (studio_name, default_currency, default_language)
VALUES ('Mimiko Studio', 'INR', 'en');

INSERT INTO public.invoice_settings (company_name)
VALUES ('Mimiko Studio');

INSERT INTO public.theme_presets (
  name, description, preset_type, is_active, is_default, is_published, config
)
VALUES (
  'Classic Ivory',
  'Warm ivory, heritage gold, and chocolate with a soft editorial feel.',
  'default',
  true,
  true,
  true,
  '{
    "primary_color": "#B88E34",
    "secondary_color": "#4A2C1D",
    "accent_color": "#D8958F",
    "background_color": "#FAF4E8",
    "card_background_color": "#FFFCF6",
    "text_color": "#4A2C1D",
    "heading_color": "#4A2C1D",
    "muted_text_color": "#715B4A",
    "border_color": "#E7D7BE",
    "button_color": "#4A2C1D",
    "button_hover_color": "#65402C",
    "header_background_color": "#FAF4E8",
    "footer_background_color": "#4A2C1D",
    "border_radius": "0.375rem",
    "shadow_style": "soft",
    "text_inverse_color": "#FAF4E8",
    "button_text_color": "#FAF4E8",
    "font_heading": "Cormorant Garamond",
    "font_body": "Mukta",
    "font_label": "Mukta",
    "home_design": "atelier",
    "corner_style": "soft",
    "mode": "light"
  }'::JSONB
);

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types) VALUES
  ('product-images', 'product-images', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']),
  ('gallery-images', 'gallery-images', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']),
  ('website-content', 'website-content', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']),
  ('inquiry-references', 'inquiry-references', false, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']),
  ('customer-uploads', 'customer-uploads', false, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

CREATE POLICY mimiko_public_assets_read ON storage.objects
FOR SELECT TO anon, authenticated
USING (bucket_id IN ('product-images', 'gallery-images', 'website-content'));

CREATE POLICY mimiko_admin_assets_insert ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
  bucket_id IN ('product-images', 'gallery-images', 'website-content')
  AND public.is_admin()
);
CREATE POLICY mimiko_admin_assets_update ON storage.objects
FOR UPDATE TO authenticated
USING (
  bucket_id IN ('product-images', 'gallery-images', 'website-content')
  AND public.is_admin()
)
WITH CHECK (
  bucket_id IN ('product-images', 'gallery-images', 'website-content')
  AND public.is_admin()
);
CREATE POLICY mimiko_admin_assets_delete ON storage.objects
FOR DELETE TO authenticated
USING (
  bucket_id IN ('product-images', 'gallery-images', 'website-content')
  AND public.is_admin()
);

CREATE POLICY mimiko_private_inquiry_assets_admin ON storage.objects
FOR ALL TO authenticated
USING (bucket_id = 'inquiry-references' AND public.is_admin())
WITH CHECK (bucket_id = 'inquiry-references' AND public.is_admin());

CREATE POLICY mimiko_customer_uploads_owner_read ON storage.objects
FOR SELECT TO authenticated
USING (
  bucket_id = 'customer-uploads'
  AND (storage.foldername(name))[1] = auth.uid()::TEXT
);
CREATE POLICY mimiko_customer_uploads_owner_insert ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'customer-uploads'
  AND (storage.foldername(name))[1] = auth.uid()::TEXT
);
CREATE POLICY mimiko_customer_uploads_owner_update ON storage.objects
FOR UPDATE TO authenticated
USING (
  bucket_id = 'customer-uploads'
  AND (storage.foldername(name))[1] = auth.uid()::TEXT
)
WITH CHECK (
  bucket_id = 'customer-uploads'
  AND (storage.foldername(name))[1] = auth.uid()::TEXT
);
CREATE POLICY mimiko_customer_uploads_owner_delete ON storage.objects
FOR DELETE TO authenticated
USING (
  bucket_id = 'customer-uploads'
  AND (storage.foldername(name))[1] = auth.uid()::TEXT
);
CREATE POLICY mimiko_customer_uploads_admin_manage ON storage.objects
FOR ALL TO authenticated
USING (bucket_id = 'customer-uploads' AND public.is_admin())
WITH CHECK (bucket_id = 'customer-uploads' AND public.is_admin());

COMMIT;
