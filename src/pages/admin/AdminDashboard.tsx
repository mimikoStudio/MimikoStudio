import { useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Calendar, Eye, FileText, FolderTree, Image as ImageIcon, LayoutDashboard,
  LogOut, Menu, MessageSquare, Package, Palette, Settings, ShoppingCart,
  TrendingUp, X,
  Users,
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import LanguageSwitcher from '../../components/LanguageSwitcher';
import ProductsManager from '../../components/admin/ProductsManager';
import InquiriesManager from '../../components/admin/InquiriesManager';
import AppointmentsManager from '../../components/admin/AppointmentsManager';
import CategoriesManager from '../../components/admin/CategoriesManager';
import SiteSettingsManager from '../../components/admin/SiteSettingsManager';
import OrdersManager from '../../components/admin/OrdersManager';
import ReportsDashboard from '../../components/admin/ReportsDashboard';
import PremiumDashboard from '../../components/admin/PremiumDashboard';
import HeroBannerManager from '../../components/admin/HeroBannerManager';
import GalleryManager from '../../components/admin/GalleryManager';
import CollectionsManager from '../../components/admin/CollectionsManager';
import WhatsAppSettingsManager from '../../components/admin/WhatsAppSettingsManager';
import DynamicContentManager from '../../components/admin/DynamicContentManager';
import FestivalThemeManager from '../../components/admin/FestivalThemeManager';
import ThemeManager from '../../components/admin/ThemeManager';
import InvoiceManager from '../../components/admin/InvoiceManager';
import UsersManager from '../../components/admin/UsersManager';

type Tab = 'overview' | 'products' | 'categories' | 'inquiries' | 'appointments' | 'orders' | 'invoices' | 'reports' | 'hero-banners' | 'gallery' | 'collections' | 'dynamic-content' | 'theme' | 'festival-themes' | 'whatsapp' | 'settings' | 'users';

const navigationGroups: { label: string; tabs: { id: Tab; label: string; icon: ReactNode }[] }[] = [
  {
    label: 'Workspace',
    tabs: [{ id: 'overview', label: 'Overview', icon: <LayoutDashboard size={17} /> }],
  },
  {
    label: 'Shop & content',
    tabs: [
      { id: 'products', label: 'Products', icon: <Package size={17} /> },
      { id: 'categories', label: 'Categories', icon: <FolderTree size={17} /> },
      { id: 'collections', label: 'Collections', icon: <Palette size={17} /> },
      { id: 'hero-banners', label: 'Hero banners', icon: <ImageIcon size={17} /> },
      { id: 'gallery', label: 'Gallery', icon: <ImageIcon size={17} /> },
      { id: 'dynamic-content', label: 'Page content', icon: <FileText size={17} /> },
      { id: 'theme', label: 'Design & theme', icon: <Palette size={17} /> },
      { id: 'festival-themes', label: 'Campaigns', icon: <Palette size={17} /> },
    ],
  },
  {
    label: 'Studio operations',
    tabs: [
      { id: 'orders', label: 'Orders', icon: <ShoppingCart size={17} /> },
      { id: 'inquiries', label: 'Inquiries', icon: <MessageSquare size={17} /> },
      { id: 'appointments', label: 'Appointments', icon: <Calendar size={17} /> },
      { id: 'invoices', label: 'Invoices', icon: <FileText size={17} /> },
      { id: 'users', label: 'Users & roles', icon: <Users size={17} /> },
    ],
  },
  {
    label: 'Insights & settings',
    tabs: [
      { id: 'reports', label: 'Reports', icon: <TrendingUp size={17} /> },
      { id: 'whatsapp', label: 'WhatsApp', icon: <MessageSquare size={17} /> },
      { id: 'settings', label: 'Settings', icon: <Settings size={17} /> },
    ],
  },
];

const allTabs = navigationGroups.flatMap(group => group.tabs);

export default function AdminDashboard() {
  const [loading, setLoading] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [authError, setAuthError] = useState('');
  const [logoutError, setLogoutError] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const location = useLocation();
  const navigate = useNavigate();
  const routeTab = location.pathname.replace(/\/+$/, '').split('/').pop() as Tab;
  const activeTab = allTabs.some(tab => tab.id === routeTab) ? routeTab : 'overview';
  const activeItem = allTabs.find(tab => tab.id === activeTab) ?? allTabs[0];
  const activeGroup = navigationGroups.find(group => group.tabs.some(tab => tab.id === activeTab))?.label ?? 'Workspace';

  const openTab = (tab: Tab) => {
    navigate(tab === 'overview' ? '/admin' : `/admin/${tab}`);
    setMobileMenuOpen(false);
  };

  useEffect(() => {
    let active = true;
    const checkAuth = async () => {
      if (!isSupabaseConfigured) {
        setAuthError('Supabase is not configured. Configure the environment before opening the admin dashboard.');
        setLoading(false);
        return;
      }

      try {
        const { data, error } = await supabase.auth.getUser();
        if (error) throw error;
        if (!data.user) {
          navigate(`/admin/login?redirectTo=${encodeURIComponent(location.pathname)}`, { replace: true });
          return;
        }
        setAdminEmail(data.user.email ?? '');

        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', data.user.id)
          .maybeSingle();
        if (profileError) throw profileError;
        if (profile?.role !== 'admin') {
          navigate('/', { replace: true });
          return;
        }
      } catch (error) {
        console.error('Unable to verify admin session:', error);
        if (active) setAuthError(error instanceof Error ? error.message : 'Unable to verify your session.');
      } finally {
        if (active) setLoading(false);
      }
    };

    void checkAuth();
    return () => {
      active = false;
    };
  }, [navigate, location.pathname]);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') navigate('/admin/login', { replace: true });
    });
    return () => subscription.unsubscribe();
  }, [navigate]);

  const handleLogout = async () => {
    setLogoutError('');
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      navigate('/admin/login');
    } catch (error) {
      console.error('Unable to sign out:', error);
      setLogoutError(error instanceof Error ? error.message : 'Unable to sign out.');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-ivory flex items-center justify-center">
        <div className="spinner-luxury" />
      </div>
    );
  }

  return (
    <div className="admin-shell">
      {mobileMenuOpen && (
        <button
          type="button"
          className="admin-sidebar-backdrop"
          aria-label="Close admin navigation"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}
      <aside className={`admin-sidebar${mobileMenuOpen ? ' is-open' : ''}`}>
        <div className="admin-sidebar__brand">
          <div className="admin-sidebar__brand-mark" aria-hidden="true">m</div>
          <div>
            <h1>Mimiko Studio</h1>
            <p>CREATIVE COMMERCE</p>
          </div>
          <button type="button" className="admin-sidebar__close" onClick={() => setMobileMenuOpen(false)} aria-label="Close navigation">
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <nav id="admin-navigation" className="admin-sidebar__nav" aria-label="Admin sections">
          {navigationGroups.map(group => (
            <div className="admin-nav-group" key={group.label}>
              <p className="admin-nav-group__label">{group.label}</p>
              {group.tabs.map(tab => (
                <button
                  type="button"
                  key={tab.id}
                  onClick={() => openTab(tab.id)}
                  aria-current={activeTab === tab.id ? 'page' : undefined}
                  className={`admin-nav-item${activeTab === tab.id ? ' is-active' : ''}`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="admin-sidebar__footer">
          <LanguageSwitcher />
          <Link to="/" className="admin-sidebar__link">
            <Eye size={16} aria-hidden="true" /> View website
          </Link>
          <div className="admin-sidebar__profile">
            <span className="admin-sidebar__avatar" aria-hidden="true">
              {adminEmail.trim().charAt(0).toUpperCase() || 'M'}
            </span>
            <span className="admin-sidebar__profile-copy">
              <strong>{adminEmail || 'Studio account'}</strong>
              <small>{authError ? 'Access limited' : 'Studio administrator'}</small>
            </span>
            <button type="button" onClick={handleLogout} className="admin-sidebar__signout" aria-label="Sign out">
              <LogOut size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <button
            type="button"
            className="admin-menu-toggle"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open admin navigation"
            aria-expanded={mobileMenuOpen}
            aria-controls="admin-navigation"
          >
            <Menu size={20} aria-hidden="true" />
          </button>
          <div className="admin-topbar__heading">
            <span className="admin-topbar__page-icon">{activeItem.icon}</span>
            <div>
              <span className="admin-topbar__eyebrow">Studio / {activeGroup}</span>
              <h2>{activeItem.label}</h2>
            </div>
          </div>
          <div className="admin-topbar__actions">
            <span className="admin-live-status"><i aria-hidden="true" /> Live workspace</span>
            <Link to="/" className="admin-topbar__store-link">
              <Eye size={16} aria-hidden="true" />
              <span>View store</span>
            </Link>
            <span className="admin-topbar__avatar" aria-label={adminEmail || 'Studio administrator'}>
              {adminEmail.trim().charAt(0).toUpperCase() || 'M'}
            </span>
          </div>
        </header>
        <div className="admin-content">
          {authError && (
            <section className="admin-access-card" role="alert">
              <div className="admin-access-card__icon"><Settings size={22} aria-hidden="true" /></div>
              <div>
                <p className="admin-access-card__eyebrow">Account permissions</p>
                <h1>Admin access required</h1>
                <p>{authError}</p>
              </div>
              <button type="button" onClick={handleLogout}>Sign out</button>
            </section>
          )}
          {logoutError && <p className="admin-alert" role="alert">{logoutError}</p>}
          {!authError && (
            <>
              {activeTab === 'overview' && <PremiumDashboard />}
              {activeTab === 'products' && <ProductsManager />}
              {activeTab === 'categories' && <CategoriesManager />}
              {activeTab === 'hero-banners' && <HeroBannerManager />}
              {activeTab === 'gallery' && <GalleryManager />}
              {activeTab === 'collections' && <CollectionsManager />}
              {activeTab === 'dynamic-content' && <DynamicContentManager />}
              {activeTab === 'theme' && <ThemeManager />}
              {activeTab === 'festival-themes' && <FestivalThemeManager />}
              {activeTab === 'inquiries' && <InquiriesManager />}
              {activeTab === 'appointments' && <AppointmentsManager />}
              {activeTab === 'orders' && <OrdersManager />}
              {activeTab === 'invoices' && <InvoiceManager />}
              {activeTab === 'users' && <UsersManager />}
              {activeTab === 'reports' && <ReportsDashboard />}
              {activeTab === 'whatsapp' && <WhatsAppSettingsManager />}
              {activeTab === 'settings' && <SiteSettingsManager />}
            </>
          )}
        </div>
      </main>
    </div>
  );
}

// Database Setup Screen
