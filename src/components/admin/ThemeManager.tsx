import { useEffect, useMemo, useState } from 'react';
import type { CSSProperties } from 'react';
import { AlertTriangle, CheckCircle2, Eye, Monitor, Palette, RefreshCw, Save, Smartphone } from 'lucide-react';
import {
  BUILT_IN_THEME_PRESETS,
  CLASSIC_IVORY_THEME,
  createThemePreset,
  listThemePresetsForAdmin,
  normalizeThemeConfig,
  publishThemePreset,
  updateThemePreset,
} from '../../lib/festivalThemeService';
import { HOME_DESIGNS } from '../../types/festivalTheme';
import type { ThemeConfig, ThemePreset } from '../../types/festivalTheme';

type PreviewMode = 'desktop' | 'mobile';
type SaveState = 'idle' | 'success' | 'error';

const colorFields: Array<{ key: keyof ThemeConfig; label: string }> = [
  { key: 'background_color', label: 'Page background' },
  { key: 'card_background_color', label: 'Card surface' },
  { key: 'text_color', label: 'Body text' },
  { key: 'heading_color', label: 'Headings' },
  { key: 'muted_text_color', label: 'Muted text' },
  { key: 'primary_color', label: 'Primary accent' },
  { key: 'secondary_color', label: 'Secondary / cocoa' },
  { key: 'accent_color', label: 'Art accent' },
  { key: 'border_color', label: 'Borders' },
  { key: 'button_color', label: 'Button background' },
  { key: 'button_text_color', label: 'Button text' },
  { key: 'button_hover_color', label: 'Button hover' },
  { key: 'header_background_color', label: 'Header' },
  { key: 'footer_background_color', label: 'Footer' },
];

const fontOptions = ['Cormorant Garamond', 'Playfair Display', 'Lora', 'DM Sans', 'Mukta', 'Mukta Vaani'];

function hexToRgb(hex: string): [number, number, number] | null {
  const normalized = hex.replace('#', '');
  if (!/^[\da-f]{6}$/i.test(normalized)) return null;
  return [
    parseInt(normalized.slice(0, 2), 16),
    parseInt(normalized.slice(2, 4), 16),
    parseInt(normalized.slice(4, 6), 16),
  ];
}

function luminance(color: string): number | null {
  const rgb = hexToRgb(color);
  if (!rgb) return null;
  const channels = rgb.map(value => {
    const channel = value / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrastRatio(foreground: string, background: string): number | null {
  const foregroundLuminance = luminance(foreground);
  const backgroundLuminance = luminance(background);
  if (foregroundLuminance === null || backgroundLuminance === null) return null;
  const lighter = Math.max(foregroundLuminance, backgroundLuminance);
  const darker = Math.min(foregroundLuminance, backgroundLuminance);
  return (lighter + 0.05) / (darker + 0.05);
}

export default function ThemeManager() {
  const [savedThemes, setSavedThemes] = useState<ThemePreset[]>([]);
  const [config, setConfig] = useState<ThemeConfig>(CLASSIC_IVORY_THEME);
  const [themeName, setThemeName] = useState('Classic Ivory');
  const [description, setDescription] = useState('');
  const [recordId, setRecordId] = useState<string | null>(null);
  const [recordPublished, setRecordPublished] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<'draft' | 'publish' | 'reset' | null>(null);
  const [previewMode, setPreviewMode] = useState<PreviewMode>('desktop');
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [message, setMessage] = useState('');
  const [loadError, setLoadError] = useState('');

  const contrastWarnings = useMemo(() => {
    const checks = [
      { label: 'body text on page', foreground: config.text_color, background: config.background_color },
      { label: 'body text on cards', foreground: config.text_color, background: config.card_background_color },
      { label: 'headings on page', foreground: config.heading_color, background: config.background_color },
      { label: 'button text on buttons', foreground: config.button_text_color || config.text_inverse_color || '#FAF4E8', background: config.button_color },
    ];
    return checks.flatMap(check => {
      const ratio = contrastRatio(check.foreground, check.background);
      return ratio !== null && ratio < 4.5 ? [`${check.label}: ${ratio.toFixed(1)}:1`] : [];
    });
  }, [config]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      const result = await listThemePresetsForAdmin();
      if (!active) return;
      setSavedThemes(result.data);
      setLoadError(result.error || '');
      setLoading(false);
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  const updateConfig = <K extends keyof ThemeConfig>(key: K, value: ThemeConfig[K]) => {
    setConfig(current => ({ ...current, [key]: value }));
    setDirty(true);
    setSaveState('idle');
    setMessage('');
  };

  const chooseBuiltIn = (name: string) => {
    const preset = BUILT_IN_THEME_PRESETS.find(item => item.name === name);
    if (!preset) return;
    setThemeName(preset.name);
    setDescription(preset.description);
    setConfig(normalizeThemeConfig(preset.config));
    setRecordId(null);
    setRecordPublished(false);
    setDirty(true);
    setSaveState('idle');
    setMessage('');
  };

  const chooseSaved = (id: string) => {
    const preset = savedThemes.find(item => item.id === id);
    if (!preset) return;
    setRecordId(preset.id);
    setRecordPublished(Boolean(preset.is_published));
    setThemeName(preset.name);
    setDescription(preset.description || '');
    setConfig(normalizeThemeConfig(preset.config));
    setDirty(false);
    setSaveState('idle');
    setMessage('');
  };

  const persistDraft = async (name = themeName, draftConfig = config): Promise<string> => {
    const selectedRecord = recordId ? savedThemes.find(item => item.id === recordId) : undefined;
    const createNew = !recordId || recordPublished;
    const draftName = createNew && selectedRecord ? `${name} draft` : name;
    const values = {
      name: draftName,
      description,
      preset_type: draftName === 'Classic Ivory' ? 'default' as const : 'custom' as const,
      is_active: false,
      is_default: false,
      is_published: false,
      config: draftConfig,
    };

    if (createNew) {
      const result = await createThemePreset(values);
      if (!result.success || !result.data) throw new Error(result.error || 'Unable to save draft.');
      setSavedThemes(current => [result.data!, ...current]);
      setRecordId(result.data.id);
      setRecordPublished(false);
      setThemeName(result.data.name);
      setDirty(false);
      return result.data.id;
    }

    const result = await updateThemePreset(recordId!, values);
    if (!result.success) throw new Error(result.error || 'Unable to save draft.');
    setSavedThemes(current => current.map(item => item.id === recordId ? { ...item, ...values } : item));
    setRecordPublished(false);
    setDirty(false);
    return recordId!;
  };

  const handleSaveDraft = async () => {
    setBusy('draft');
    setSaveState('idle');
    setMessage('');
    try {
      await persistDraft();
      setSaveState('success');
      setMessage('Draft saved. It is not visible to visitors.');
    } catch (error) {
      setSaveState('error');
      setMessage(error instanceof Error ? error.message : 'Unable to save draft.');
    } finally {
      setBusy(null);
    }
  };

  const handlePublish = async () => {
    setBusy('publish');
    setSaveState('idle');
    setMessage('');
    try {
      const id = dirty || !recordId ? await persistDraft() : recordId;
      const result = await publishThemePreset(id);
      if (!result.success) throw new Error(result.error || 'Unable to publish theme.');
      const refreshed = await listThemePresetsForAdmin();
      setSavedThemes(refreshed.data);
      setRecordId(id);
      setRecordPublished(true);
      setDirty(false);
      setSaveState('success');
      setMessage('Theme published as the site default.');
    } catch (error) {
      setSaveState('error');
      setMessage(error instanceof Error ? error.message : 'Unable to publish theme.');
    } finally {
      setBusy(null);
    }
  };

  const handleResetClassic = async () => {
    setBusy('reset');
    setSaveState('idle');
    setMessage('');
    try {
      const result = await createThemePreset({
        name: 'Classic Ivory',
        description: BUILT_IN_THEME_PRESETS[0].description,
        preset_type: 'default',
        is_active: false,
        is_default: false,
        is_published: false,
        config: CLASSIC_IVORY_THEME,
      });
      if (!result.success || !result.data) throw new Error(result.error || 'Unable to prepare Classic Ivory.');
      const published = await publishThemePreset(result.data.id);
      if (!published.success) throw new Error(published.error || 'Unable to publish Classic Ivory.');
      setConfig(CLASSIC_IVORY_THEME);
      setThemeName('Classic Ivory');
      setDescription(BUILT_IN_THEME_PRESETS[0].description);
      setRecordId(result.data.id);
      setRecordPublished(true);
      setDirty(false);
      const refreshed = await listThemePresetsForAdmin();
      setSavedThemes(refreshed.data);
      setSaveState('success');
      setMessage('Classic Ivory is now the published site default.');
    } catch (error) {
      setSaveState('error');
      setMessage(error instanceof Error ? error.message : 'Unable to reset the theme.');
    } finally {
      setBusy(null);
    }
  };

  const previewStyle = {
    '--preview-page': config.background_color,
    '--preview-surface': config.card_background_color,
    '--preview-text': config.text_color,
    '--preview-heading': config.heading_color,
    '--preview-muted': config.muted_text_color,
    '--preview-primary': config.primary_color,
    '--preview-secondary': config.secondary_color,
    '--preview-accent': config.accent_color,
    '--preview-button': config.button_color,
    '--preview-button-text': config.button_text_color || config.text_inverse_color || '#FAF4E8',
    '--preview-border': config.border_color,
    '--preview-header': config.header_background_color,
    '--preview-footer': config.footer_background_color,
    '--preview-inverse': config.text_inverse_color || '#FAF4E8',
    '--preview-radius': config.corner_style === 'sharp' ? '0.125rem' : config.corner_style === 'rounded' ? '0.875rem' : '0.375rem',
    '--preview-heading-font': config.font_heading,
    '--preview-body-font': config.font_body,
  } as CSSProperties;

  return (
    <section className="space-y-6" aria-labelledby="theme-manager-title">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-gold">Brand experience</p>
          <h2 id="theme-manager-title" className="font-heading text-3xl text-chocolate">Theme studio</h2>
          <p className="mt-1 max-w-2xl text-sm text-coffee">
            Shape the storefront palette, typography, and feel. Drafts stay private until you publish.
          </p>
        </div>
        <button type="button" className="btn-outline inline-flex items-center gap-2" onClick={handleResetClassic} disabled={busy !== null}>
          <RefreshCw size={16} aria-hidden="true" />
          {busy === 'reset' ? 'Resetting…' : 'Reset Classic Ivory'}
        </button>
      </header>

      {loadError && (
        <div className="flex gap-3 rounded-sm border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950" role="alert">
          <AlertTriangle size={18} aria-hidden="true" />
          <div>
            <p className="font-semibold">Saved themes could not be loaded.</p>
            <p>{loadError} You can still preview built-in presets; saving requires the approved database migration and an admin session.</p>
          </div>
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div className="space-y-5">
          <section className="rounded-sm border border-beige/60 bg-pearl p-5">
            <div className="mb-4 flex items-center gap-2">
              <Palette size={18} className="text-gold" aria-hidden="true" />
              <h3 className="font-heading text-xl text-chocolate">Start with a preset</h3>
                  <button
                    type="button"
                    className="btn-outline ml-auto"
                    onClick={() => {
                      setThemeName('New custom theme');
                      setDescription('');
                      setConfig(CLASSIC_IVORY_THEME);
                      setRecordId(null);
                      setRecordPublished(false);
                      setDirty(true);
                      setSaveState('idle');
                      setMessage('');
                    }}
                  >
                    Create a theme
                  </button>
            </div>
            <div className="grid gap-2 sm:grid-cols-3">
              {BUILT_IN_THEME_PRESETS.map(preset => (
                <button
                  type="button"
                  key={preset.name}
                  onClick={() => chooseBuiltIn(preset.name)}
                  aria-pressed={themeName === preset.name && !recordId}
                  className={`rounded-sm border p-3 text-left transition-colors focus-visible:outline ${
                    themeName === preset.name && !recordId
                      ? 'border-gold bg-cream/70'
                      : 'border-beige/50 hover:border-gold'
                  }`}
                >
                  <span className="mb-2 flex gap-1" aria-hidden="true">
                    {[preset.config.background_color, preset.config.primary_color, preset.config.secondary_color].map(color => (
                      <span key={color} className="h-4 w-4 rounded-full border border-black/10" style={{ backgroundColor: color }} />
                    ))}
                  </span>
                  <span className="block text-sm font-semibold text-chocolate">{preset.name}</span>
                </button>
              ))}
            </div>

            <label className="mt-4 block text-sm font-medium text-chocolate" htmlFor="saved-theme">
              Or open a saved theme
            </label>
            <select id="saved-theme" className="select-luxury mt-1" value={recordId || ''} onChange={event => chooseSaved(event.target.value)} disabled={loading}>
              <option value="">{loading ? 'Loading themes…' : 'Choose a saved theme'}</option>
              {savedThemes.map(theme => (
                <option key={theme.id} value={theme.id}>
                  {theme.name}{theme.is_default ? ' — Published default' : theme.is_published ? ' — Published' : ' — Draft'}
                </option>
              ))}
            </select>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium text-chocolate" htmlFor="theme-name">
                Theme name
                <input id="theme-name" className="input-luxury mt-1" value={themeName} maxLength={60} onChange={event => {
                  setThemeName(event.target.value);
                  setDirty(true);
                }} />
              </label>
              <label className="block text-sm font-medium text-chocolate" htmlFor="theme-description">
                Short description
                <input id="theme-description" className="input-luxury mt-1" value={description} maxLength={140} onChange={event => {
                  setDescription(event.target.value);
                  setDirty(true);
                }} />
              </label>
            </div>
          </section>

          <section className="rounded-sm border border-beige/60 bg-pearl p-5">
            <div className="mb-4">
              <h3 className="font-heading text-xl text-chocolate">Primary landing page</h3>
              <p className="mt-1 text-sm text-coffee">Choose the storefront layout visitors see when they open Mimiko Studio.</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {HOME_DESIGNS.map((design) => (
                <button
                  type="button"
                  key={design.id}
                  onClick={() => updateConfig('home_design', design.id)}
                  aria-pressed={(config.home_design || 'atelier') === design.id}
                  className={`home-design-option${(config.home_design || 'atelier') === design.id ? ' is-selected' : ''}`}
                >
                  <span className={`home-design-option__art home-design-option__art--${design.id}`} aria-hidden="true">
                    <span />
                    <span />
                    <span />
                  </span>
                  <span className="home-design-option__copy">
                    <strong>{design.name}</strong>
                    <span>{design.description}</span>
                  </span>
                </button>
              ))}
            </div>
          </section>

          <section className="rounded-sm border border-beige/60 bg-pearl p-5">
            <h3 className="mb-4 font-heading text-xl text-chocolate">Colors</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              {colorFields.map(field => (
                <label key={field.key} className="flex items-center justify-between gap-3 rounded-sm border border-beige/40 p-3 text-sm text-chocolate">
                  <span>{field.label}</span>
                  <input
                    type="color"
                    aria-label={field.label}
                    value={String(config[field.key] || '#000000')}
                    onChange={event => updateConfig(field.key, event.target.value)}
                    className="h-9 w-12 cursor-pointer rounded-sm border border-beige bg-transparent p-1"
                  />
                </label>
              ))}
            </div>
          </section>

          <section className="rounded-sm border border-beige/60 bg-pearl p-5">
            <h3 className="mb-4 font-heading text-xl text-chocolate">Typography and finish</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium text-chocolate" htmlFor="heading-font">
                Heading font
                <select id="heading-font" className="select-luxury mt-1" value={config.font_heading} onChange={event => updateConfig('font_heading', event.target.value)}>
                  {fontOptions.map(font => <option key={font} value={font}>{font}</option>)}
                </select>
              </label>
              <label className="block text-sm font-medium text-chocolate" htmlFor="body-font">
                Site-wide body font
                <select id="body-font" className="select-luxury mt-1" value={config.font_body} onChange={event => updateConfig('font_body', event.target.value)}>
                  {fontOptions.map(font => <option key={font} value={font}>{font}</option>)}
                </select>
              </label>
              <label className="block text-sm font-medium text-chocolate" htmlFor="label-font">
                Interface and button font
                <select id="label-font" className="select-luxury mt-1" value={config.font_label} onChange={event => updateConfig('font_label', event.target.value)}>
                  {fontOptions.map(font => <option key={font} value={font}>{font}</option>)}
                </select>
              </label>
              <label className="block text-sm font-medium text-chocolate" htmlFor="corner-style">
                Corner style
                <select id="corner-style" className="select-luxury mt-1" value={config.corner_style} onChange={event => updateConfig('corner_style', event.target.value as ThemeConfig['corner_style'])}>
                  <option value="sharp">Sharp</option>
                  <option value="soft">Soft</option>
                  <option value="rounded">Rounded</option>
                </select>
              </label>
              <label className="block text-sm font-medium text-chocolate" htmlFor="theme-mode">
                Color mode
                <select id="theme-mode" className="select-luxury mt-1" value={config.mode} onChange={event => updateConfig('mode', event.target.value as ThemeConfig['mode'])}>
                  <option value="light">Light</option>
                  <option value="dark">Dark</option>
                </select>
              </label>
            </div>
          </section>
        </div>

        <div className="space-y-5">
          <section className="rounded-sm border border-beige/60 bg-pearl p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <Eye size={18} className="text-gold" aria-hidden="true" />
                  <h3 className="font-heading text-xl text-chocolate">Live preview</h3>
                </div>
                <p className="mt-1 text-sm text-coffee">Preview only; publishing is required to affect visitors.</p>
              </div>
              <div className="inline-flex rounded-sm border border-beige p-1" aria-label="Preview viewport">
                <button type="button" onClick={() => setPreviewMode('desktop')} aria-pressed={previewMode === 'desktop'} aria-label="Desktop preview" className={`rounded-sm p-2 ${previewMode === 'desktop' ? 'bg-chocolate text-ivory' : 'text-coffee'}`}>
                  <Monitor size={18} aria-hidden="true" />
                </button>
                <button type="button" onClick={() => setPreviewMode('mobile')} aria-pressed={previewMode === 'mobile'} aria-label="Mobile preview" className={`rounded-sm p-2 ${previewMode === 'mobile' ? 'bg-chocolate text-ivory' : 'text-coffee'}`}>
                  <Smartphone size={18} aria-hidden="true" />
                </button>
              </div>
            </div>
            <div className={`theme-preview-frame ${previewMode === 'mobile' ? 'theme-preview-frame--mobile' : ''}`}>
              <div className={`theme-preview theme-preview--${config.home_design || 'atelier'}`} style={previewStyle} data-theme-mode={config.mode}>
                <div className="theme-preview__header">
                  <span className="font-heading text-xl">Mimiko Studio</span>
                  <span className="theme-preview__nav">Collections&nbsp;&nbsp; Shop&nbsp;&nbsp; Our Story</span>
                </div>
                <div className="theme-preview__hero">
                  <p className="theme-preview__eyebrow">Paint · Create · Be You</p>
                  <h4>Art, made personal.</h4>
                  <p>Hand-painted fabric pieces, thoughtfully made for your everyday.</p>
                  <button type="button">Explore the collection</button>
                </div>
                <div className="theme-preview__products">
                  <div className="theme-preview__art" aria-label="Artwork color preview">
                    <span />
                    <span />
                    <span />
                  </div>
                  <div className="theme-preview__product-copy">
                    <strong>Painted by hand</strong>
                    <span>One-of-a-kind fabric art</span>
                    <b>₹1,250</b>
                  </div>
                </div>
                <div className="theme-preview__footer">Made slowly. Made with care.</div>
              </div>
            </div>
          </section>

          {contrastWarnings.length > 0 && (
            <div className="flex gap-3 rounded-sm border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950" role="status" aria-live="polite">
              <AlertTriangle size={18} className="shrink-0" aria-hidden="true" />
              <div>
                <p className="font-semibold">Some text may be difficult to read.</p>
                <p>For WCAG AA, normal text should reach 4.5:1 contrast. Low-contrast pairs: {contrastWarnings.join('; ')}.</p>
              </div>
            </div>
          )}

          {saveState !== 'idle' && (
            <div className={`flex gap-3 rounded-sm border p-4 text-sm ${saveState === 'success' ? 'border-emerald-300 bg-emerald-50 text-emerald-950' : 'border-red-300 bg-red-50 text-red-950'}`} role={saveState === 'error' ? 'alert' : 'status'} aria-live="polite">
              {saveState === 'success' ? <CheckCircle2 size={18} aria-hidden="true" /> : <AlertTriangle size={18} aria-hidden="true" />}
              <span>{message}</span>
            </div>
          )}

          <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
            <button type="button" className="btn-secondary inline-flex items-center justify-center gap-2" onClick={handleSaveDraft} disabled={busy !== null || !themeName.trim()}>
              <Save size={16} aria-hidden="true" />
              {busy === 'draft' ? 'Saving…' : 'Save draft'}
            </button>
            <button type="button" className="btn-primary inline-flex items-center justify-center gap-2" onClick={handlePublish} disabled={busy !== null || !themeName.trim()}>
              <CheckCircle2 size={16} aria-hidden="true" />
              {busy === 'publish' ? 'Publishing…' : 'Publish as site default'}
            </button>
          </div>
          <p className="text-right text-xs text-coffee">
            {recordPublished && !dirty ? 'This theme is published.' : 'Unpublished changes are only visible in this editor.'}
          </p>
        </div>
      </div>
    </section>
  );
}
