import { useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Calendar, Eye, FileText, FolderTree, Image as ImageIcon, LayoutDashboard,
  LogOut, Menu, MessageSquare, Package, Palette, Settings, ShoppingCart,
  TrendingUp, X,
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

type Tab = 'overview' | 'products' | 'categories' | 'inquiries' | 'appointments' | 'orders' | 'invoices' | 'reports' | 'hero-banners' | 'gallery' | 'collections' | 'dynamic-content' | 'theme' | 'festival-themes' | 'whatsapp' | 'settings';

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [loading, setLoading] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [authError, setAuthError] = useState('');
  const [logoutError, setLogoutError] = useState('');
  const navigate = useNavigate();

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
          navigate('/admin/login');
          return;
        }

        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', data.user.id)
          .maybeSingle();
        if (profileError) throw profileError;
        if (profile?.role !== 'admin') {
          setAuthError('This account does not have admin access.');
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

  const tabs: { id: Tab; label: string; icon: ReactNode }[] = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard size={16} /> },
    { id: 'products', label: 'Products', icon: <Package size={16} /> },
    { id: 'categories', label: 'Categories', icon: <FolderTree size={16} /> },
    { id: 'hero-banners', label: 'Hero banners', icon: <Palette size={16} /> },
    { id: 'gallery', label: 'Gallery', icon: <ImageIcon size={16} /> },
    { id: 'collections', label: 'Collections', icon: <Palette size={16} /> },
    { id: 'dynamic-content', label: 'Dynamic content', icon: <LayoutDashboard size={16} /> },
    { id: 'theme', label: 'Theme', icon: <Palette size={16} /> },
    { id: 'festival-themes', label: 'Festival themes', icon: <Palette size={16} /> },
    { id: 'inquiries', label: 'Inquiries', icon: <MessageSquare size={16} /> },
    { id: 'appointments', label: 'Appointments', icon: <Calendar size={16} /> },
    { id: 'orders', label: 'Orders', icon: <ShoppingCart size={16} /> },
    { id: 'invoices', label: 'Invoices', icon: <FileText size={16} /> },
    { id: 'reports', label: 'Reports', icon: <TrendingUp size={16} /> },
    { id: 'whatsapp', label: 'WhatsApp', icon: <MessageSquare size={16} /> },
    { id: 'settings', label: 'Settings', icon: <Settings size={16} /> },
  ];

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
          <div className="admin-sidebar__brand-mark" aria-hidden="true">M</div>
          <div>
            <h1>Mimiko Studio</h1>
            <p>Admin workspace</p>
          </div>
          <button type="button" className="admin-sidebar__close" onClick={() => setMobileMenuOpen(false)} aria-label="Close navigation">
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <nav id="admin-navigation" className="admin-sidebar__nav" aria-label="Admin sections">
          {tabs.map(tab => (
            <button
              type="button"
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id);
                setMobileMenuOpen(false);
              }}
              aria-current={activeTab === tab.id ? 'page' : undefined}
              className={`admin-nav-item${activeTab === tab.id ? ' is-active' : ''}`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </nav>

        <div className="admin-sidebar__footer">
          <LanguageSwitcher />
          <Link to="/" className="admin-sidebar__link">
            <Eye size={16} aria-hidden="true" /> View website
          </Link>
          <button type="button" onClick={handleLogout} className="admin-sidebar__link">
            <LogOut size={16} aria-hidden="true" /> Sign out
          </button>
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
          <div>
            <span>Admin workspace</span>
            <h2>{tabs.find(tab => tab.id === activeTab)?.label}</h2>
          </div>
        </header>
        {authError && (
          <div className="admin-alert" role="alert">
            <p>{authError}</p>
            <button type="button" onClick={handleLogout}>Sign out</button>
          </div>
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
            {activeTab === 'reports' && <ReportsDashboard />}
            {activeTab === 'whatsapp' && <WhatsAppSettingsManager />}
            {activeTab === 'settings' && <SiteSettingsManager />}
          </>
        )}
      </main>
    </div>
  );
}

// Database Setup Screen
