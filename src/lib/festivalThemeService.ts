import { supabase } from './supabase';
import type { ThemePreset, FestivalCampaign, CampaignBanner, ThemeRevision, ThemeConfig } from '../types/festivalTheme';

export const CLASSIC_IVORY_THEME: ThemeConfig = {
  primary_color: '#718574',
  secondary_color: '#29362D',
  accent_color: '#DDE6DC',
  background_color: '#F7F6F0',
  card_background_color: '#FCFBF7',
  text_color: '#29362D',
  heading_color: '#29362D',
  muted_text_color: '#58665B',
  border_color: '#D9DED5',
  button_color: '#29362D',
  button_hover_color: '#3B4A3F',
  header_background_color: '#F7F6F0',
  footer_background_color: '#EEF1EA',
  border_radius: '0.75rem',
  shadow_style: 'soft',
  text_inverse_color: '#F7F6F0',
  button_text_color: '#F7F6F0',
  font_heading: 'Cormorant Garamond',
  font_body: 'DM Sans',
  font_label: 'DM Sans',
  home_design: 'editorial',
  corner_style: 'soft',
  mode: 'light',
};

export const BUILT_IN_THEME_PRESETS: Array<{ name: string; description: string; config: ThemeConfig }> = [
  {
    name: 'Classic Ivory',
    description: 'Warm ivory, heritage gold, and chocolate with a soft editorial feel.',
    config: CLASSIC_IVORY_THEME,
  },
  {
    name: 'Dark Cocoa',
    description: 'A deep cocoa canvas with warm gold and high-contrast type.',
    config: {
      ...CLASSIC_IVORY_THEME,
      primary_color: '#D7B662',
      secondary_color: '#211812',
      accent_color: '#D8958F',
      background_color: '#211812',
      card_background_color: '#32241A',
      text_color: '#F6EAD4',
      heading_color: '#F6EAD4',
      muted_text_color: '#D6C1A6',
      border_color: '#684C36',
      button_color: '#B88E34',
      button_hover_color: '#D2AD4D',
      header_background_color: '#211812',
      footer_background_color: '#15100C',
      text_inverse_color: '#F6EAD4',
      button_text_color: '#211812',
      home_design: 'editorial',
      corner_style: 'rounded',
      mode: 'dark',
    },
  },
  {
    name: 'Festive',
    description: 'Hand-painted rose and marigold accents for seasonal celebrations.',
    config: {
      ...CLASSIC_IVORY_THEME,
      primary_color: '#A86D26',
      secondary_color: '#58362B',
      accent_color: '#C65D57',
      background_color: '#F9EFE0',
      card_background_color: '#FFFAF1',
      text_color: '#44271E',
      heading_color: '#44271E',
      muted_text_color: '#765847',
      border_color: '#E7CDA8',
      button_color: '#58362B',
      button_hover_color: '#754837',
      header_background_color: '#F9EFE0',
      footer_background_color: '#44271E',
      text_inverse_color: '#FAF4E8',
      button_text_color: '#FAF4E8',
      home_design: 'botanical',
      corner_style: 'soft',
      mode: 'light',
    },
  },
];

const FONT_OPTIONS: Record<string, string> = {
  'Cormorant Garamond': '"Cormorant Garamond", "Mukta", "Mukta Vaani", "Noto Sans Devanagari", "Noto Sans Gujarati", Georgia, serif',
  'Playfair Display': '"Playfair Display", "Mukta", "Mukta Vaani", "Noto Sans Devanagari", "Noto Sans Gujarati", Georgia, serif',
  Lora: 'Lora, "Mukta", "Mukta Vaani", "Noto Sans Devanagari", "Noto Sans Gujarati", Georgia, serif',
  'DM Sans': '"DM Sans", "Mukta", "Mukta Vaani", "Noto Sans Devanagari", "Noto Sans Gujarati", sans-serif',
  Mukta: '"Mukta", "Mukta Vaani", "Noto Sans Devanagari", "Noto Sans Gujarati", sans-serif',
  'Mukta Vaani': '"Mukta Vaani", "Mukta", "Noto Sans Gujarati", "Noto Sans Devanagari", sans-serif',
};

export function normalizeThemeConfig(config?: Partial<ThemeConfig> | null): ThemeConfig {
  const normalized = { ...CLASSIC_IVORY_THEME, ...config };
  normalized.font_heading = FONT_OPTIONS[normalized.font_heading || ''] ? normalized.font_heading : CLASSIC_IVORY_THEME.font_heading;
  normalized.font_body = FONT_OPTIONS[normalized.font_body || ''] ? normalized.font_body : CLASSIC_IVORY_THEME.font_body;
  normalized.font_label = FONT_OPTIONS[normalized.font_label || ''] ? normalized.font_label : CLASSIC_IVORY_THEME.font_label;
  normalized.home_design = ['atelier', 'botanical', 'journal', 'editorial'].includes(normalized.home_design || '')
    ? normalized.home_design
    : 'atelier';
  normalized.corner_style = ['sharp', 'soft', 'rounded'].includes(normalized.corner_style || '')
    ? normalized.corner_style
    : 'soft';
  normalized.mode = normalized.mode === 'dark' ? 'dark' : 'light';
  return normalized;
}

export async function getPublishedSiteTheme(): Promise<ThemeConfig> {
  try {
    const now = new Date().toISOString();
    const { data: campaigns, error: campaignError } = await supabase
      .from('festival_campaigns')
      .select('theme_preset:theme_presets(config, is_published)')
      .eq('is_active', true)
      .eq('status', 'active')
      .or(`start_date.is.null,start_date.lte.${now}`)
      .or(`end_date.is.null,end_date.gte.${now}`)
      .order('priority', { ascending: false })
      .limit(1);

    if (campaignError) throw campaignError;
    const festivalPreset = campaigns?.[0]?.theme_preset as { config?: Partial<ThemeConfig>; is_published?: boolean } | null;
    if (festivalPreset?.is_published && festivalPreset.config) {
      return normalizeThemeConfig(festivalPreset.config);
    }

    const { data, error } = await supabase
      .from('theme_presets')
      .select('config')
      .eq('is_default', true)
      .eq('is_published', true)
      .maybeSingle();

    if (error) throw error;
    return data?.config ? normalizeThemeConfig(data.config) : CLASSIC_IVORY_THEME;
  } catch (error) {
    console.error('Unable to load the published site theme; using Classic Ivory:', error);
    return CLASSIC_IVORY_THEME;
  }
}

export async function listThemePresetsForAdmin(): Promise<{ data: ThemePreset[]; error?: string }> {
  try {
    const { data, error } = await supabase
      .from('theme_presets')
      .select('*')
      .order('updated_at', { ascending: false });

    if (error) throw error;
    return { data: data || [] };
  } catch (error) {
    console.error('Unable to load theme presets:', error);
    return { data: [], error: error instanceof Error ? error.message : 'Unable to load theme presets.' };
  }
}

export async function publishThemePreset(id: string): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase.rpc('publish_theme_preset', { p_theme_id: id });
    if (error) throw error;
    window.dispatchEvent(new Event('site-theme-changed'));
    return { success: true };
  } catch (error) {
    console.error('Unable to publish theme preset:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Unable to publish theme.' };
  }
}

// ============================================
// THEME PRESETS
// ============================================

export async function getActiveThemePreset(): Promise<ThemePreset | null> {
  try {
    const { data, error } = await supabase
      .from('theme_presets')
      .select('*')
      .eq('is_active', true)
      .eq('is_default', false)
      .single();

    if (error || !data) {
      // Fallback to default theme
      const { data: defaultData, error: defaultError } = await supabase
        .from('theme_presets')
        .select('*')
        .eq('is_default', true)
        .single();

      if (defaultError || !defaultData) return null;
      return defaultData;
    }

    return data;
  } catch (error) {
    console.error('Error fetching active theme:', error);
    return null;
  }
}

export async function getAllThemePresets(): Promise<ThemePreset[]> {
  try {
    const { data, error } = await supabase
      .from('theme_presets')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error('Error fetching theme presets:', error);
    return [];
  }
}

export async function createThemePreset(preset: Partial<ThemePreset>): Promise<{ success: boolean; data?: ThemePreset; error?: string }> {
  try {
    const { data, error } = await supabase
      .from('theme_presets')
      .insert([preset])
      .select()
      .single();

    if (error) throw error;
    return { success: true, data };
  } catch (error: any) {
    console.error('Error creating theme preset:', error);
    return { success: false, error: error.message };
  }
}

export async function updateThemePreset(id: string, updates: Partial<ThemePreset>): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase
      .from('theme_presets')
      .update(updates)
      .eq('id', id);

    if (error) throw error;
    return { success: true };
  } catch (error: any) {
    console.error('Error updating theme preset:', error);
    return { success: false, error: error.message };
  }
}

export async function deleteThemePreset(id: string): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase
      .from('theme_presets')
      .delete()
      .eq('id', id);

    if (error) throw error;
    return { success: true };
  } catch (error: any) {
    console.error('Error deleting theme preset:', error);
    return { success: false, error: error.message };
  }
}

export async function activateThemePreset(id: string): Promise<{ success: boolean; error?: string }> {
  try {
    // Deactivate all other themes
    await supabase
      .from('theme_presets')
      .update({ is_active: false })
      .neq('id', id);

    // Activate selected theme
    const { error } = await supabase
      .from('theme_presets')
      .update({ is_active: true })
      .eq('id', id);

    if (error) throw error;
    return { success: true };
  } catch (error: any) {
    console.error('Error activating theme preset:', error);
    return { success: false, error: error.message };
  }
}

// ============================================
// FESTIVAL CAMPAIGNS
// ============================================

export async function getActiveCampaigns(): Promise<FestivalCampaign[]> {
  try {
    const now = new Date().toISOString();
    const { data, error } = await supabase
      .from('festival_campaigns')
      .select('*, theme_preset:theme_presets(*), banners:campaign_banners(*)')
      .eq('is_active', true)
      .eq('status', 'active')
      .or(`end_date.is.null,end_date.gte.${now}`)
      .order('priority', { ascending: false });

    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error('Error fetching active campaigns:', error);
    return [];
  }
}

export async function getAllCampaigns(): Promise<FestivalCampaign[]> {
  try {
    const { data, error } = await supabase
      .from('festival_campaigns')
      .select('*, theme_preset:theme_presets(*), banners:campaign_banners(*)')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error('Error fetching all campaigns:', error);
    return [];
  }
}

export async function createCampaign(campaign: Partial<FestivalCampaign>): Promise<{ success: boolean; data?: FestivalCampaign; error?: string }> {
  try {
    const { data, error } = await supabase
      .from('festival_campaigns')
      .insert([campaign])
      .select()
      .single();

    if (error) throw error;
    return { success: true, data };
  } catch (error: any) {
    console.error('Error creating campaign:', error);
    return { success: false, error: error.message };
  }
}

export async function updateCampaign(id: string, updates: Partial<FestivalCampaign>): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase
      .from('festival_campaigns')
      .update(updates)
      .eq('id', id);

    if (error) throw error;
    return { success: true };
  } catch (error: any) {
    console.error('Error updating campaign:', error);
    return { success: false, error: error.message };
  }
}

export async function deleteCampaign(id: string): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase
      .from('festival_campaigns')
      .delete()
      .eq('id', id);

    if (error) throw error;
    return { success: true };
  } catch (error: any) {
    console.error('Error deleting campaign:', error);
    return { success: false, error: error.message };
  }
}

export async function scheduleCampaign(id: string, startDate: string, endDate?: string): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase
      .from('festival_campaigns')
      .update({
        status: 'scheduled',
        start_date: startDate,
        end_date: endDate,
      })
      .eq('id', id);

    if (error) throw error;
    return { success: true };
  } catch (error: any) {
    console.error('Error scheduling campaign:', error);
    return { success: false, error: error.message };
  }
}

export async function activateCampaign(id: string): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase
      .from('festival_campaigns')
      .update({ status: 'active' })
      .eq('id', id);

    if (error) throw error;
    return { success: true };
  } catch (error: any) {
    console.error('Error activating campaign:', error);
    return { success: false, error: error.message };
  }
}

// ============================================
// CAMPAIGN BANNERS
// ============================================

export async function getCampaignBanners(campaignId: string): Promise<CampaignBanner[]> {
  try {
    const { data, error } = await supabase
      .from('campaign_banners')
      .select('*')
      .eq('campaign_id', campaignId)
      .eq('is_active', true)
      .order('display_order', { ascending: true });

    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error('Error fetching campaign banners:', error);
    return [];
  }
}

export async function createCampaignBanner(banner: Partial<CampaignBanner>): Promise<{ success: boolean; data?: CampaignBanner; error?: string }> {
  try {
    const { data, error } = await supabase
      .from('campaign_banners')
      .insert([banner])
      .select()
      .single();

    if (error) throw error;
    return { success: true, data };
  } catch (error: any) {
    console.error('Error creating campaign banner:', error);
    return { success: false, error: error.message };
  }
}

export async function updateCampaignBanner(id: string, updates: Partial<CampaignBanner>): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase
      .from('campaign_banners')
      .update(updates)
      .eq('id', id);

    if (error) throw error;
    return { success: true };
  } catch (error: any) {
    console.error('Error updating campaign banner:', error);
    return { success: false, error: error.message };
  }
}

export async function deleteCampaignBanner(id: string): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase
      .from('campaign_banners')
      .delete()
      .eq('id', id);

    if (error) throw error;
    return { success: true };
  } catch (error: any) {
    console.error('Error deleting campaign banner:', error);
    return { success: false, error: error.message };
  }
}

// ============================================
// THEME REVISIONS
// ============================================

export async function createThemeRevision(themePresetId: string, config: ThemeConfig, createdBy?: string, notes?: string): Promise<{ success: boolean; data?: ThemeRevision; error?: string }> {
  try {
    // Get latest revision number
    const { data: latestRevision } = await supabase
      .from('theme_revisions')
      .select('revision_number')
      .eq('theme_preset_id', themePresetId)
      .order('revision_number', { ascending: false })
      .limit(1)
      .single();

    const revisionNumber = latestRevision ? latestRevision.revision_number + 1 : 1;

    const { data, error } = await supabase
      .from('theme_revisions')
      .insert([{
        theme_preset_id: themePresetId,
        revision_number: revisionNumber,
        config,
        created_by: createdBy,
        notes,
      }])
      .select()
      .single();

    if (error) throw error;
    return { success: true, data };
  } catch (error: any) {
    console.error('Error creating theme revision:', error);
    return { success: false, error: error.message };
  }
}

export async function getThemeRevisions(themePresetId: string): Promise<ThemeRevision[]> {
  try {
    const { data, error } = await supabase
      .from('theme_revisions')
      .select('*')
      .eq('theme_preset_id', themePresetId)
      .order('revision_number', { ascending: false });

    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error('Error fetching theme revisions:', error);
    return [];
  }
}

export async function restoreThemeRevision(revisionId: string): Promise<{ success: boolean; error?: string }> {
  try {
    // Get the revision
    const { data: revision, error: fetchError } = await supabase
      .from('theme_revisions')
      .select('*')
      .eq('id', revisionId)
      .single();

    if (fetchError || !revision) {
      throw new Error('Revision not found');
    }

    // Update the theme preset with the revision config
    const { error: updateError } = await supabase
      .from('theme_presets')
      .update({ config: revision.config })
      .eq('id', revision.theme_preset_id);

    if (updateError) throw updateError;
    return { success: true };
  } catch (error: any) {
    console.error('Error restoring theme revision:', error);
    return { success: false, error: error.message };
  }
}

// ============================================
// THEME APPLICATION
// ============================================

export function applyThemeToDocument(config: ThemeConfig) {
  const root = document.documentElement;
  const theme = normalizeThemeConfig(config);
  const radius = theme.corner_style === 'sharp'
    ? '0.125rem'
    : theme.corner_style === 'rounded'
      ? '0.875rem'
      : theme.border_radius || '0.375rem';
  const shadows = theme.shadow_style === 'none'
    ? { card: 'none', hover: 'none' }
    : theme.shadow_style === 'dramatic'
      ? {
          card: '0 0.75rem 2rem color-mix(in srgb, var(--color-text) 16%, transparent)',
          hover: '0 1.5rem 3.5rem color-mix(in srgb, var(--color-text) 24%, transparent)',
        }
      : {
          card: '0 0.5rem 2rem color-mix(in srgb, var(--color-text) 8%, transparent)',
          hover: '0 1.25rem 3.75rem color-mix(in srgb, var(--color-text) 12%, transparent)',
        };

  root.dataset.themeMode = theme.mode || 'light';
  root.dataset.homeDesign = theme.home_design || 'atelier';
  root.style.colorScheme = theme.mode || 'light';
  root.style.setProperty('--color-primary', theme.primary_color);
  root.style.setProperty('--color-secondary', theme.secondary_color);
  root.style.setProperty('--color-accent', theme.accent_color);
  root.style.setProperty('--color-background', theme.background_color);
  root.style.setProperty('--color-page', theme.background_color);
  root.style.setProperty('--color-card-bg', theme.card_background_color);
  root.style.setProperty('--color-surface', theme.card_background_color);
  root.style.setProperty('--color-text', theme.text_color);
  root.style.setProperty('--color-heading', theme.heading_color);
  root.style.setProperty('--color-muted', theme.muted_text_color);
  root.style.setProperty('--color-border', theme.border_color);
  root.style.setProperty('--color-button', theme.button_color);
  root.style.setProperty('--color-button-hover', theme.button_hover_color);
  root.style.setProperty('--color-header-bg', theme.header_background_color);
  root.style.setProperty('--color-footer-bg', theme.footer_background_color);
  root.style.setProperty('--color-text-inverse', theme.text_inverse_color || '#FAF4E8');
  root.style.setProperty('--color-button-text', theme.button_text_color || theme.text_inverse_color || '#FAF4E8');
  root.style.setProperty('--type-heading', FONT_OPTIONS[theme.font_heading || ''] || FONT_OPTIONS['Cormorant Garamond']);
  root.style.setProperty('--type-body', FONT_OPTIONS[theme.font_body || ''] || FONT_OPTIONS.Mukta);
  root.style.setProperty('--type-body-hindi', FONT_OPTIONS[theme.font_body || ''] || FONT_OPTIONS.Mukta);
  root.style.setProperty('--type-body-gujarati', FONT_OPTIONS[theme.font_body || ''] || FONT_OPTIONS.Mukta);
  root.style.setProperty('--type-label', FONT_OPTIONS[theme.font_label || ''] || FONT_OPTIONS.Mukta);
  root.style.setProperty('--radius-card', radius);
  root.style.setProperty('--radius-control', radius);
  root.style.setProperty('--shadow-card', shadows.card);
  root.style.setProperty('--shadow-card-hover', shadows.hover);
}

export function getLocalizedBannerContent(banner: CampaignBanner, language: 'en' | 'hi' | 'gu') {
  return {
    title: banner[`title_${language}`] || banner.title_en || '',
    subtitle: banner[`subtitle_${language}`] || banner.subtitle_en || '',
    description: banner[`description_${language}`] || banner.description_en || '',
    ctaText: banner[`cta_text_${language}`] || banner.cta_text_en || '',
  };
}
