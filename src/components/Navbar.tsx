import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Download, Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useSiteSettings } from '../context/SiteSettingsContext';
import { useI18n } from '../i18n/I18nContext';
import LanguageSwitcher from './LanguageSwitcher';
import { supabase } from '../lib/supabase';

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const navLinks = [
  { labelKey: 'home', path: '/' },
  { labelKey: 'shop', path: '/shop' },
  { labelKey: 'signatureCollections', path: '/signature-collections' },
  { labelKey: 'customCreations', path: '/custom-creations' },
  { labelKey: 'bookAppointment', path: '/book-appointment' },
  { labelKey: 'ourStory', path: '/our-story' },
  { labelKey: 'gallery', path: '/gallery' },
  { labelKey: 'contact', path: '/contact' },
] as const;

export default function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [logoFailed, setLogoFailed] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [showIosInstallHelp, setShowIosInstallHelp] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [installError, setInstallError] = useState('');
  const { totalItems } = useCart();
  const { settings } = useSiteSettings();
  const { t } = useI18n();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 24);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setIsMobileOpen(false);
    setIsSearchOpen(false);
  }, [location]);

  useEffect(() => {
    setLogoFailed(false);
  }, [settings.logo_url]);

  useEffect(() => {
    let active = true;
    const updateAdminRole = async (userId?: string) => {
      if (!userId) {
        if (active) setIsAdmin(false);
        return;
      }
      const { data, error } = await supabase.from('profiles').select('role').eq('id', userId).maybeSingle();
      if (error) {
        console.error('Unable to verify navigation role:', error);
        if (active) setIsAdmin(false);
        return;
      }
      if (active) setIsAdmin(data?.role === 'admin');
    };

    void supabase.auth.getSession().then(({ data, error }) => {
      if (error) {
        console.error('Unable to restore navigation session:', error);
        return;
      }
      void updateAdminRole(data.session?.user.id);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      window.setTimeout(() => void updateAdminRole(session?.user.id), 0);
    });

    const onInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallPromptEvent);
    };
    const onInstalled = () => {
      setInstallPrompt(null);
      setShowIosInstallHelp(false);
    };
    const iosDevice = /iphone|ipad|ipod/i.test(navigator.userAgent);
    setIsIos(iosDevice && !window.matchMedia('(display-mode: standalone)').matches);
    window.addEventListener('beforeinstallprompt', onInstallPrompt);
    window.addEventListener('appinstalled', onInstalled);

    return () => {
      active = false;
      subscription.unsubscribe();
      window.removeEventListener('beforeinstallprompt', onInstallPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const installApp = async () => {
    setInstallError('');
    try {
      if (installPrompt) {
        await installPrompt.prompt();
        await installPrompt.userChoice;
        setInstallPrompt(null);
      } else if (isIos) {
        setShowIosInstallHelp((visible) => !visible);
      }
    } catch (error) {
      console.error('Unable to open the app install prompt:', error);
      setInstallError('The install prompt is unavailable right now. Please try again later.');
    }
  };

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const query = searchQuery.trim();
    navigate(query ? `/shop?search=${encodeURIComponent(query)}` : '/shop');
    setIsSearchOpen(false);
    setSearchQuery('');
  };

  return (
    <nav className={`nav-shell nav-glass${isScrolled ? ' is-scrolled' : ''}`} aria-label="Main navigation">
      <div className="nav-shell__inner">
        <Link to="/" className="nav-brand" aria-label={`${settings.site_name} home`}>
          {settings.logo_url && !logoFailed ? (
            <img
              src={settings.logo_url}
              alt=""
              className="nav-brand__logo"
              onError={() => setLogoFailed(true)}
            />
          ) : (
            <span className="nav-brand__mark" aria-hidden="true">M</span>
          )}
          <span className="nav-brand__copy">
            <span className="nav-brand__name">{settings.site_name}</span>
            <span className="nav-brand__tagline">{settings.site_tagline || 'Paint · Create · Be You'}</span>
          </span>
        </Link>

        <div className="nav-desktop-links">
          {navLinks.map((link) => (
            <Link
              key={link.path}
              to={link.path}
              aria-current={location.pathname === link.path ? 'page' : undefined}
              className={`nav-link${location.pathname === link.path ? ' is-active' : ''}`}
            >
              {t.nav[link.labelKey]}
            </Link>
          ))}
        </div>

        <div className="nav-actions">
          {(installPrompt || isIos) && (
            <button type="button" className="nav-install-button" onClick={() => void installApp()}>
              <Download size={15} aria-hidden="true" />
              <span>Install App</span>
            </button>
          )}
          {isAdmin && <Link to="/admin" className="nav-admin-link">Admin Portal</Link>}
          <div className="nav-language"><LanguageSwitcher /></div>
          <button
            type="button"
            className="nav-icon-button nav-search-toggle"
            onClick={() => {
              setIsSearchOpen((open) => !open);
              setIsMobileOpen(false);
            }}
            aria-label={t.nav.search}
            aria-expanded={isSearchOpen}
            aria-controls="site-search-panel"
          >
            {isSearchOpen ? <X size={18} aria-hidden="true" /> : <Search size={18} aria-hidden="true" />}
          </button>
          <Link to="/account" className="nav-icon-button nav-account-link" aria-label={t.nav.account}>
            <User size={18} aria-hidden="true" />
          </Link>
          <Link to="/cart" className="nav-icon-button nav-cart-link" aria-label={`${t.cart.title}${totalItems > 0 ? `, ${totalItems} items` : ''}`}>
            <ShoppingBag size={18} aria-hidden="true" />
            {totalItems > 0 && <span className="nav-cart-count">{totalItems}</span>}
          </Link>
          <button
            type="button"
            className="nav-icon-button nav-menu-toggle"
            onClick={() => {
              setIsMobileOpen((open) => !open);
              setIsSearchOpen(false);
            }}
            aria-label={isMobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={isMobileOpen}
            aria-controls="mobile-navigation"
          >
            {isMobileOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {(showIosInstallHelp || installError) && (
        <p className="nav-install-help" role="status">
          {installError || 'To install Mimiko Studio, tap Share in Safari, then choose “Add to Home Screen”.'}
        </p>
      )}

      {isSearchOpen && (
        <div id="site-search-panel" className="nav-search-panel">
          <form role="search" onSubmit={submitSearch}>
            <label htmlFor="site-product-search" className="sr-only">Search handmade pieces</label>
            <Search size={18} aria-hidden="true" />
            <input
              id="site-product-search"
              type="search"
              autoFocus
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder={t.nav.search}
            />
            <button type="submit" className="btn-primary">Search</button>
          </form>
        </div>
      )}

      {isMobileOpen && (
        <div id="mobile-navigation" className="nav-mobile-panel">
          {navLinks.map((link) => (
            <Link
              key={link.path}
              to={link.path}
              aria-current={location.pathname === link.path ? 'page' : undefined}
              className={`nav-mobile-link${location.pathname === link.path ? ' is-active' : ''}`}
            >
              {t.nav[link.labelKey]}
            </Link>
          ))}
          <div className="nav-mobile-panel__footer">
            <LanguageSwitcher />
            <Link to="/account">{t.nav.account}</Link>
          </div>
        </div>
      )}
    </nav>
  );
}
