-- Publish one visitor-facing default theme, allow active festival overrides,
-- and restrict theme/campaign writes to verified admins.

ALTER TABLE public.theme_presets
  ADD COLUMN IF NOT EXISTS is_published BOOLEAN NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'admin'
  );
$$;

DO $$
DECLARE
  classic_id UUID;
  classic_config JSONB := '{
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
    "corner_style": "soft",
    "mode": "light"
  }'::JSONB;
BEGIN
  SELECT id
  INTO classic_id
  FROM public.theme_presets
  WHERE is_default = true
  ORDER BY updated_at DESC NULLS LAST, created_at DESC
  LIMIT 1;

  UPDATE public.theme_presets
  SET is_default = false;

  IF classic_id IS NULL THEN
    INSERT INTO public.theme_presets (
      name, description, preset_type, is_active, is_default, is_published, config
    )
    VALUES (
      'Classic Ivory',
      'Warm ivory, heritage gold, and chocolate with an editorial feel.',
      'default',
      true,
      true,
      true,
      classic_config
    );
  ELSE
    UPDATE public.theme_presets
    SET name = 'Classic Ivory',
        description = 'Warm ivory, heritage gold, and chocolate with an editorial feel.',
        preset_type = 'default',
        is_active = true,
        is_default = true,
        is_published = true,
        config = classic_config
    WHERE id = classic_id;
  END IF;
END;
$$;

UPDATE public.theme_presets AS preset
SET is_published = EXISTS (
  SELECT 1
  FROM public.festival_campaigns AS campaign
  WHERE campaign.theme_preset_id = preset.id
    AND campaign.is_active = true
    AND campaign.status = 'active'
    AND (campaign.start_date IS NULL OR campaign.start_date <= NOW())
    AND (campaign.end_date IS NULL OR campaign.end_date >= NOW())
)
OR preset.is_default;

CREATE UNIQUE INDEX IF NOT EXISTS theme_presets_single_default_idx
  ON public.theme_presets (is_default)
  WHERE is_default = true;

ALTER TABLE public.theme_presets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.festival_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaign_banners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.theme_revisions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "theme_presets_public_read" ON public.theme_presets;
DROP POLICY IF EXISTS "theme_presets_admin_all" ON public.theme_presets;
DROP POLICY IF EXISTS "theme_presets_admin_select" ON public.theme_presets;
DROP POLICY IF EXISTS "theme_presets_admin_insert" ON public.theme_presets;
DROP POLICY IF EXISTS "theme_presets_admin_update" ON public.theme_presets;
DROP POLICY IF EXISTS "theme_presets_admin_delete" ON public.theme_presets;

CREATE POLICY "theme_presets_public_read"
ON public.theme_presets
FOR SELECT
TO anon, authenticated
USING (
  is_published = true
  AND (
    is_default = true
    OR EXISTS (
      SELECT 1
      FROM public.festival_campaigns AS campaign
      WHERE campaign.theme_preset_id = theme_presets.id
        AND campaign.is_active = true
        AND campaign.status = 'active'
        AND (campaign.start_date IS NULL OR campaign.start_date <= NOW())
        AND (campaign.end_date IS NULL OR campaign.end_date >= NOW())
    )
  )
);

CREATE POLICY "theme_presets_admin_select"
ON public.theme_presets
FOR SELECT
TO authenticated
USING (public.is_admin());

CREATE POLICY "theme_presets_admin_insert"
ON public.theme_presets
FOR INSERT
TO authenticated
WITH CHECK (public.is_admin());

CREATE POLICY "theme_presets_admin_update"
ON public.theme_presets
FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

CREATE POLICY "theme_presets_admin_delete"
ON public.theme_presets
FOR DELETE
TO authenticated
USING (public.is_admin());

DROP POLICY IF EXISTS "festival_campaigns_public_read" ON public.festival_campaigns;
DROP POLICY IF EXISTS "festival_campaigns_admin_all" ON public.festival_campaigns;
DROP POLICY IF EXISTS "festival_campaigns_admin_manage" ON public.festival_campaigns;

CREATE POLICY "festival_campaigns_public_read"
ON public.festival_campaigns
FOR SELECT
TO anon, authenticated
USING (
  is_active = true
  AND status = 'active'
  AND (start_date IS NULL OR start_date <= NOW())
  AND (end_date IS NULL OR end_date >= NOW())
);

CREATE POLICY "festival_campaigns_admin_manage"
ON public.festival_campaigns
FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "campaign_banners_public_read" ON public.campaign_banners;
DROP POLICY IF EXISTS "campaign_banners_admin_all" ON public.campaign_banners;
DROP POLICY IF EXISTS "campaign_banners_admin_manage" ON public.campaign_banners;

CREATE POLICY "campaign_banners_public_read"
ON public.campaign_banners
FOR SELECT
TO anon, authenticated
USING (
  is_active = true
  AND EXISTS (
    SELECT 1
    FROM public.festival_campaigns AS campaign
    WHERE campaign.id = campaign_banners.campaign_id
      AND campaign.is_active = true
      AND campaign.status = 'active'
      AND (campaign.start_date IS NULL OR campaign.start_date <= NOW())
      AND (campaign.end_date IS NULL OR campaign.end_date >= NOW())
  )
);

CREATE POLICY "campaign_banners_admin_manage"
ON public.campaign_banners
FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "theme_revisions_admin_all" ON public.theme_revisions;
DROP POLICY IF EXISTS "theme_revisions_admin_manage" ON public.theme_revisions;

CREATE POLICY "theme_revisions_admin_manage"
ON public.theme_revisions
FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

CREATE OR REPLACE FUNCTION public.publish_theme_preset(p_theme_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only administrators can publish themes'
      USING ERRCODE = '42501';
  END IF;

  UPDATE public.theme_presets
  SET is_default = false
  WHERE is_default = true;

  UPDATE public.theme_presets
  SET is_default = true,
      is_published = true,
      is_active = true
  WHERE id = p_theme_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Theme preset not found';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.publish_theme_preset(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.publish_theme_preset(UUID) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_active_theme()
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT COALESCE(
    (
      SELECT preset.config
      FROM public.festival_campaigns AS campaign
      JOIN public.theme_presets AS preset ON preset.id = campaign.theme_preset_id
      WHERE campaign.is_active = true
        AND campaign.status = 'active'
        AND preset.is_published = true
        AND (campaign.start_date IS NULL OR campaign.start_date <= NOW())
        AND (campaign.end_date IS NULL OR campaign.end_date >= NOW())
      ORDER BY campaign.priority DESC, campaign.created_at DESC
      LIMIT 1
    ),
    (
      SELECT config
      FROM public.theme_presets
      WHERE is_default = true
        AND is_published = true
      LIMIT 1
    ),
    '{}'::JSONB
  );
$$;
