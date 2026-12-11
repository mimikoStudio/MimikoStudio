import { useEffect, useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Activity, AlertTriangle, ArrowRight, CalendarDays, Clock3, MessageCircle,
  Package, ShoppingBag, Sparkles, TrendingUp,
} from 'lucide-react';
import { useDashboardStats, useProducts, useInquiries, useAppointments } from '../../hooks/useData';
import { supabase } from '../../lib/supabase';

interface RecentActivity {
  id: string;
  type: 'order' | 'inquiry' | 'appointment';
  title: string;
  description: string;
  timestamp: string;
  status?: string;
}

interface LowStockProduct {
  id: string;
  name: string;
  stock_quantity: number;
  categories?: { name?: string } | null;
}

interface MetricCard {
  title: string;
  value: number;
  detail: string;
  icon: LucideIcon;
  href: string;
  tone: 'mint' | 'blue' | 'gold' | 'rose';
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value);
}

function formatActivityDate(value: string) {
  return new Date(value).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function PremiumDashboard() {
  const { stats, loading: statsLoading } = useDashboardStats();
  const { products, loading: productsLoading } = useProducts({ showAll: true, limit: 5 });
  const { inquiries } = useInquiries();
  const { appointments } = useAppointments();
  const [recentActivity, setRecentActivity] = useState<RecentActivity[]>([]);
  const [lowStockProducts, setLowStockProducts] = useState<LowStockProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let active = true;

    const loadDashboardData = async () => {
      setLoading(true);
      setLoadError('');

      try {
        const [ordersResult, stockResult] = await Promise.all([
          supabase
            .from('orders')
            .select('id, order_number, total_amount, customer_name, created_at, order_status')
            .order('created_at', { ascending: false })
            .limit(4),
          supabase
            .from('products')
            .select('id, name, stock_quantity, categories(name)')
            .eq('is_published', true)
            .lte('stock_quantity', 5)
            .order('stock_quantity', { ascending: true })
            .limit(5),
        ]);

        if (ordersResult.error) throw ordersResult.error;
        if (stockResult.error) throw stockResult.error;

        const orderActivity: RecentActivity[] = (ordersResult.data ?? []).map(order => ({
          id: order.id,
          type: 'order',
          title: `Order #${order.order_number}`,
          description: `${formatCurrency(Number(order.total_amount))} · ${order.customer_name}`,
          timestamp: order.created_at,
          status: order.order_status,
        }));
        const inquiryActivity: RecentActivity[] = inquiries.slice(0, 3).map(inquiry => ({
          id: `inquiry-${inquiry.id}`,
          type: 'inquiry',
          title: `Inquiry from ${inquiry.customer_name}`,
          description: inquiry.product_type || 'Custom request',
          timestamp: inquiry.created_at,
          status: inquiry.status,
        }));
        const appointmentActivity: RecentActivity[] = appointments.slice(0, 3).map(appointment => ({
          id: `appointment-${appointment.id}`,
          type: 'appointment',
          title: `Appointment with ${appointment.customer_name}`,
          description: `${appointment.appointment_date} · ${appointment.start_time}`,
          timestamp: appointment.created_at,
          status: appointment.status,
        }));

        if (!active) return;
        setRecentActivity(
          [...orderActivity, ...inquiryActivity, ...appointmentActivity]
            .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
            .slice(0, 6),
        );
        setLowStockProducts((stockResult.data ?? []) as LowStockProduct[]);
      } catch (error) {
        console.error('Unable to load admin dashboard details:', error);
        if (active) {
          setLoadError(error instanceof Error ? error.message : 'Dashboard details could not be loaded.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadDashboardData();
    return () => {
      active = false;
    };
  }, [appointments, inquiries]);

  const metricCards: MetricCard[] = [
    {
      title: 'Products',
      value: stats.totalProducts,
      detail: `${stats.activeProducts} published`,
      icon: Package,
      href: '/admin/products',
      tone: 'mint',
    },
    {
      title: 'Orders',
      value: stats.totalOrders,
      detail: 'Orders in your studio',
      icon: ShoppingBag,
      href: '/admin/orders',
      tone: 'blue',
    },
    {
      title: 'Open inquiries',
      value: stats.pendingInquiries,
      detail: `${stats.totalInquiries} total inquiries`,
      icon: MessageCircle,
      href: '/admin/inquiries',
      tone: 'gold',
    },
    {
      title: 'Appointment requests',
      value: stats.newAppointments,
      detail: `${stats.confirmedAppointments} confirmed`,
      icon: CalendarDays,
      href: '/admin/appointments',
      tone: 'rose',
    },
  ];

  if (loading || statsLoading) {
    return (
      <div className="admin-overview__loading" role="status" aria-label="Loading dashboard">
        <div className="spinner-luxury" />
        <span>Gathering your studio overview…</span>
      </div>
    );
  }

  return (
    <div className="admin-overview">
      <section className="admin-overview__hero">
        <div className="admin-overview__hero-copy">
          <span className="admin-overview__eyebrow"><Sparkles size={14} aria-hidden="true" /> Your studio at a glance</span>
          <h1>Make room for the good work.</h1>
          <p>Products, orders and customer conversations—together in one calm workspace.</p>
        </div>
        <Link to="/admin/reports" className="admin-overview__hero-action">
          <TrendingUp size={17} aria-hidden="true" />
          <span>View reports</span>
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
        <div className="admin-overview__hero-art" aria-hidden="true">
          <span className="admin-overview__hero-orbit admin-overview__hero-orbit--one" />
          <span className="admin-overview__hero-orbit admin-overview__hero-orbit--two" />
          <span className="admin-overview__hero-sparkle">✳</span>
        </div>
      </section>

      {loadError && (
        <div className="admin-overview__error" role="alert">
          <AlertTriangle size={17} aria-hidden="true" />
          <span>Some dashboard details could not be loaded: {loadError}</span>
        </div>
      )}

      <section className="admin-metrics" aria-label="Store metrics">
        {metricCards.map(card => (
          <Link to={card.href} key={card.title} className={`admin-metric-card admin-metric-card--${card.tone}`}>
            <span className="admin-metric-card__icon"><card.icon size={19} aria-hidden="true" /></span>
            <span className="admin-metric-card__body">
              <span className="admin-metric-card__label">{card.title}</span>
              <strong>{card.value.toLocaleString('en-IN')}</strong>
              <small>{card.detail}</small>
            </span>
            <ArrowRight className="admin-metric-card__arrow" size={17} aria-hidden="true" />
          </Link>
        ))}
      </section>

      <section className="admin-overview__grid">
        <div className="admin-panel admin-panel--activity">
          <div className="admin-panel__heading">
            <div>
              <span className="admin-overview__eyebrow">The latest</span>
              <h2>Recent activity</h2>
            </div>
            <span className="admin-panel__heading-icon"><Activity size={18} aria-hidden="true" /></span>
          </div>

          {recentActivity.length === 0 ? (
            <div className="admin-empty-state">
              <span><Clock3 size={22} aria-hidden="true" /></span>
              <strong>Your studio is ready</strong>
              <p>New orders, inquiries and appointments will appear here.</p>
            </div>
          ) : (
            <div className="admin-activity-list">
              {recentActivity.map(activity => (
                <article className="admin-activity-item" key={activity.id}>
                  <span className={`admin-activity-item__marker admin-activity-item__marker--${activity.type}`}>
                    {activity.type === 'order' && <ShoppingBag size={16} aria-hidden="true" />}
                    {activity.type === 'inquiry' && <MessageCircle size={16} aria-hidden="true" />}
                    {activity.type === 'appointment' && <CalendarDays size={16} aria-hidden="true" />}
                  </span>
                  <div className="admin-activity-item__copy">
                    <strong>{activity.title}</strong>
                    <span>{activity.description}</span>
                  </div>
                  <div className="admin-activity-item__meta">
                    {activity.status && <span className="admin-status-chip">{activity.status.replace(/_/g, ' ')}</span>}
                    <time dateTime={activity.timestamp}>{formatActivityDate(activity.timestamp)}</time>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>

        <div className="admin-panel admin-panel--stock">
          <div className="admin-panel__heading">
            <div>
              <span className="admin-overview__eyebrow">Inventory</span>
              <h2>Stock watch</h2>
            </div>
            <span className="admin-panel__heading-icon admin-panel__heading-icon--warning">
              <AlertTriangle size={18} aria-hidden="true" />
            </span>
          </div>
          {lowStockProducts.length === 0 ? (
            <div className="admin-empty-state admin-empty-state--compact">
              <span><Package size={22} aria-hidden="true" /></span>
              <strong>Stock looks healthy</strong>
              <p>No published items are at five units or below.</p>
            </div>
          ) : (
            <div className="admin-stock-list">
              {lowStockProducts.map(product => (
                <Link to="/admin/products" className="admin-stock-item" key={product.id}>
                  <span className="admin-stock-item__image"><Package size={18} aria-hidden="true" /></span>
                  <span className="admin-stock-item__copy">
                    <strong>{product.name}</strong>
                    <small>{product.categories?.name || 'Uncategorized'}</small>
                  </span>
                  <span className={`admin-stock-item__count${product.stock_quantity === 0 ? ' is-empty' : ''}`}>
                    {product.stock_quantity === 0 ? 'Out' : product.stock_quantity}
                  </span>
                </Link>
              ))}
            </div>
          )}
          <Link to="/admin/products" className="admin-panel__footer-link">
            Manage inventory <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
      </section>

      <section className="admin-panel admin-products-panel">
        <div className="admin-panel__heading">
          <div>
            <span className="admin-overview__eyebrow">Recently added</span>
            <h2>Products in your collection</h2>
          </div>
          <Link to="/admin/products" className="admin-panel__text-link">
            All products <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>

        {productsLoading ? (
          <div className="admin-products-loading"><div className="spinner-luxury" /></div>
        ) : products.length === 0 ? (
          <div className="admin-empty-state admin-empty-state--products">
            <span><Package size={22} aria-hidden="true" /></span>
            <strong>Your first piece starts here</strong>
            <p>Add a product to begin building your online collection.</p>
            <Link to="/admin/products" className="admin-overview__button">Open product manager</Link>
          </div>
        ) : (
          <div className="admin-product-grid">
            {products.map(product => (
              <Link to="/admin/products" className="admin-product-card" key={product.id}>
                <span className="admin-product-card__image">
                  {product.images?.[0]?.image_url ? (
                    <img src={product.images[0].image_url} alt="" loading="lazy" />
                  ) : (
                    <Package size={25} aria-hidden="true" />
                  )}
                  {product.is_featured && <span className="admin-product-card__badge">Featured</span>}
                </span>
                <span className="admin-product-card__details">
                  <strong>{product.name}</strong>
                  <small>{product.stock_quantity} in stock</small>
                  <b>{formatCurrency(Number(product.price))}</b>
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
