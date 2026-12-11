import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { ArrowLeft, Check, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useI18n } from '../i18n/I18nContext';
import { createWhatsAppLink, isSupabaseConfigured, supabase } from '../lib/supabase';
import { getCategoryArtwork, getImageUrl } from '../lib/imageUtils';
import { useSiteSettings } from '../context/SiteSettingsContext';

const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export default function Cart() {
  const { items, removeItem, updateQuantity, totalPrice, clearCart } = useCart();
  const { language, t } = useI18n();
  const { settings } = useSiteSettings();
  const [showCheckout, setShowCheckout] = useState(false);
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const [orderNumber, setOrderNumber] = useState('');
  const [whatsAppUrl, setWhatsAppUrl] = useState('');
  const idempotencyKey = useRef<string | null>(null);
  const [checkoutData, setCheckoutData] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    pincode: '',
    notes: '',
  });

  const shippingFeeSetting = Number(settings.shipping_fee);
  const freeShippingMinimum = Number(settings.free_shipping_minimum);
  const shippingFee = totalPrice >= freeShippingMinimum ? 0 : shippingFeeSetting;
  const finalTotal = totalPrice + shippingFee;
  const locale = language === 'hi' ? 'hi-IN' : language === 'gu' ? 'gu-IN' : 'en-IN';

  const updateCheckoutField = (field: keyof typeof checkoutData, value: string) => {
    setCheckoutData((current) => ({ ...current, [field]: value }));
  };

  const handleQuantityChange = async (productId: string, quantity: number) => {
    const result = await updateQuantity(productId, quantity);
    if (!result.success) setCheckoutError(result.message || t.common.error);
    else setCheckoutError('');
  };

  const handleCheckout = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setCheckoutError('');
    setIsSubmitting(true);

    try {
      if (!isSupabaseConfigured) {
        throw new Error('Checkout is unavailable because the store is not connected to Supabase.');
      }

      idempotencyKey.current ??= crypto.randomUUID();
      const { data, error } = await supabase.functions.invoke('guest-checkout', {
        body: {
          idempotency_key: idempotencyKey.current,
          customer: {
            name: checkoutData.name,
            email: checkoutData.email,
            phone: checkoutData.phone,
            shipping_address: `${checkoutData.address}, ${checkoutData.city} - ${checkoutData.pincode}`,
          },
          items: items.map((item) => ({
            product_id: item.product.id,
            quantity: item.quantity,
            selected_options: {
              size: item.selectedSize || '',
              color: item.selectedColor || '',
            },
          })),
        },
      });

      if (error) {
        if (error.context instanceof Response) {
          const responseBody = await error.context.clone().json().catch(() => null);
          if (typeof responseBody?.error === 'string') {
            throw new Error(responseBody.error);
          }
        }
        throw new Error(error.message);
      }

      if (!data || typeof data.order_number !== 'string' || typeof data.total_amount !== 'number') {
        throw new Error('Checkout completed without a valid order confirmation. Please contact the studio before retrying.');
      }

      const confirmedTotal = data.total_amount;
      const message = [
        `New Order ${data.order_number}`,
        '',
        `Customer: ${checkoutData.name}`,
        `Phone: ${checkoutData.phone}`,
        `Total: ${currencyFormatter.format(confirmedTotal)}`,
        '',
        'Items:',
        ...items.map((item) => `- ${item.product.name} x${item.quantity}`),
      ].join('\n');

      setOrderNumber(data.order_number);
      setWhatsAppUrl(createWhatsAppLink(message));
      setOrderPlaced(true);
      idempotencyKey.current = null;
      clearCart();
    } catch (error) {
      console.error('Error placing order:', error);
      setCheckoutError(error instanceof Error ? error.message : t.common.error);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (orderPlaced) {
    return (
      <main className="cart-page cart-page--state">
        <section className="cart-state-card" aria-labelledby="order-success-title">
          <span className="cart-state-card__icon"><Check size={26} aria-hidden="true" /></span>
          <p className="cart-eyebrow">{t.common.success}</p>
          <h1 id="order-success-title">{t.order.confirmed}</h1>
          <p className="cart-state-card__description">
            {t.order.orderNumber}: <strong>{orderNumber}</strong>. We’ll contact you soon to confirm payment and delivery.
          </p>
          <div className="cart-state-card__actions">
            {whatsAppUrl && (
              <a href={whatsAppUrl} target="_blank" rel="noopener noreferrer" className="btn-primary">
                Continue on WhatsApp
              </a>
            )}
            <Link to="/shop" className="btn-secondary">{t.cart.continueShopping}</Link>
          </div>
        </section>
      </main>
    );
  }

  if (items.length === 0) {
    return (
      <main className="cart-page cart-page--state">
        <section className="cart-state-card">
          <span className="cart-state-card__icon"><ShoppingBag size={26} aria-hidden="true" /></span>
          <h1>{t.cart.empty}</h1>
          <p className="cart-state-card__description">{t.cart.emptyMessage}</p>
          <Link to="/shop" className="btn-primary">{t.cart.continueShopping}</Link>
        </section>
      </main>
    );
  }

  return (
    <main className="cart-page">
      <div className="cart-content">
        <header className="cart-heading">
          <div>
            <Link to="/shop" className="cart-back-link"><ArrowLeft size={15} aria-hidden="true" /> {t.cart.continueShopping}</Link>
            <h1>{showCheckout ? t.checkout.title : t.cart.title}</h1>
          </div>
          {!showCheckout && (
            <p>{items.length} {items.length === 1 ? t.cart.item : t.cart.items}</p>
          )}
        </header>

        {checkoutError && (
          <div className="cart-error" role="alert">
            <p>{checkoutError}</p>
          </div>
        )}

        {showCheckout ? (
          <section className="checkout-layout">
            <form onSubmit={handleCheckout} className="checkout-card">
              <h2>{t.checkout.customerInfo}</h2>
              <div className="checkout-form-grid">
                <label className="checkout-field checkout-field--wide">
                  <span>{t.checkout.fullName} *</span>
                  <input autoComplete="name" required value={checkoutData.name} onChange={(event) => updateCheckoutField('name', event.target.value)} />
                </label>
                <label className="checkout-field">
                  <span>{t.checkout.email} *</span>
                  <input type="email" autoComplete="email" required value={checkoutData.email} onChange={(event) => updateCheckoutField('email', event.target.value)} />
                </label>
                <label className="checkout-field">
                  <span>{t.checkout.phone} *</span>
                  <input type="tel" autoComplete="tel" required value={checkoutData.phone} onChange={(event) => updateCheckoutField('phone', event.target.value)} />
                </label>
                <label className="checkout-field checkout-field--wide">
                  <span>{t.checkout.address} *</span>
                  <textarea autoComplete="street-address" required rows={3} value={checkoutData.address} onChange={(event) => updateCheckoutField('address', event.target.value)} />
                </label>
                <label className="checkout-field">
                  <span>{t.checkout.city} *</span>
                  <input autoComplete="address-level2" required value={checkoutData.city} onChange={(event) => updateCheckoutField('city', event.target.value)} />
                </label>
                <label className="checkout-field">
                  <span>{t.checkout.pincode} *</span>
                  <input autoComplete="postal-code" inputMode="numeric" required value={checkoutData.pincode} onChange={(event) => updateCheckoutField('pincode', event.target.value)} />
                </label>
                <label className="checkout-field checkout-field--wide">
                  <span>{t.checkout.orderNotes}</span>
                  <textarea rows={2} value={checkoutData.notes} onChange={(event) => updateCheckoutField('notes', event.target.value)} />
                </label>
              </div>

              <div className="checkout-form-actions">
                <button type="submit" className="btn-primary" disabled={isSubmitting}>
                  {isSubmitting ? t.common.loading : t.checkout.placeOrder}
                </button>
                <button type="button" className="btn-secondary" onClick={() => setShowCheckout(false)}>
                  {t.common.back}
                </button>
              </div>
              <p className="checkout-note">Payment is arranged via WhatsApp after order confirmation.</p>
            </form>

            <OrderSummary
              items={items}
              subtotal={totalPrice}
              shippingFee={shippingFee}
              total={finalTotal}
              freeShippingMinimum={freeShippingMinimum}
              locale={locale}
            />
          </section>
        ) : (
          <section className="cart-layout">
            <div className="cart-items" aria-label="Cart items">
              {items.map((item) => {
                const image = getImageUrl(item.product.images?.[0]?.image_url) || getCategoryArtwork(item.product.category?.slug);
                const unitPrice = item.product.sale_price ?? item.product.price;

                return (
                  <article key={item.product.id} className="cart-line-item">
                    <div className="cart-line-item__image">
                      <div className="product-image-placeholder" aria-hidden="true" />
                      <img
                        src={image}
                        alt={item.product.images?.[0]?.image_url ? item.product.images[0].alt_text || item.product.name : ''}
                        onError={(event) => {
                          if (event.currentTarget.dataset.fallbackAttempted) {
                            event.currentTarget.remove();
                            return;
                          }
                          event.currentTarget.dataset.fallbackAttempted = 'true';
                          event.currentTarget.src = getCategoryArtwork(item.product.category?.slug);
                        }}
                      />
                    </div>
                    <div className="cart-line-item__details">
                      <h2>{item.product.name}</h2>
                      {(item.selectedSize || item.selectedColor) && (
                        <p>
                          {item.selectedSize && `${t.product.size}: ${item.selectedSize}`}
                          {item.selectedSize && item.selectedColor && ' · '}
                          {item.selectedColor && `${t.product.color}: ${item.selectedColor}`}
                        </p>
                      )}
                      <p className="cart-line-item__price">{currencyFormatter.format(unitPrice)}</p>
                      {item.quantity >= item.product.stock_quantity && (
                        <p className="cart-stock-note">{t.product.onlyLeft.replace('{count}', String(item.product.stock_quantity))}</p>
                      )}
                    </div>
                    <div className="cart-line-item__controls">
                      <button
                        type="button"
                        className="cart-remove-button"
                        onClick={() => removeItem(item.product.id)}
                        aria-label={`${t.cart.remove}: ${item.product.name}`}
                      >
                        <Trash2 size={17} aria-hidden="true" />
                      </button>
                      <div className="cart-quantity">
                        <button
                          type="button"
                          onClick={() => void handleQuantityChange(item.product.id, item.quantity - 1)}
                          aria-label={`${t.product.quantity} -`}
                        >
                          <Minus size={14} aria-hidden="true" />
                        </button>
                        <span aria-live="polite">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => void handleQuantityChange(item.product.id, item.quantity + 1)}
                          disabled={item.quantity >= item.product.stock_quantity}
                          aria-label={`${t.product.quantity} +`}
                        >
                          <Plus size={14} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
            <OrderSummary
              items={items}
              subtotal={totalPrice}
              shippingFee={shippingFee}
              total={finalTotal}
              freeShippingMinimum={freeShippingMinimum}
              locale={locale}
              onCheckout={() => setShowCheckout(true)}
            />
          </section>
        )}
      </div>
    </main>
  );
}

interface OrderSummaryProps {
  items: ReturnType<typeof useCart>['items'];
  subtotal: number;
  shippingFee: number;
  total: number;
  freeShippingMinimum: number;
  locale: string;
  onCheckout?: () => void;
}

function OrderSummary({
  items,
  subtotal,
  shippingFee,
  total,
  freeShippingMinimum,
  locale,
  onCheckout,
}: OrderSummaryProps) {
  const { t } = useI18n();
  const formatter = new Intl.NumberFormat(locale, { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });

  return (
    <aside className="cart-summary" aria-labelledby="cart-summary-title">
      <h2 id="cart-summary-title">{t.checkout.orderSummary}</h2>
      {onCheckout && (
        <div className="cart-summary__lines">
          {items.map((item) => (
            <div key={item.product.id}>
              <span>{item.product.name} × {item.quantity}</span>
              <span>{formatter.format((item.product.sale_price ?? item.product.price) * item.quantity)}</span>
            </div>
          ))}
        </div>
      )}
      <div className="cart-summary__row">
        <span>{t.cart.subtotal}</span><span>{formatter.format(subtotal)}</span>
      </div>
      <div className="cart-summary__row">
        <span>{t.cart.shipping}</span>
        <span>{shippingFee === 0 ? t.cart.free : formatter.format(shippingFee)}</span>
      </div>
      {subtotal < freeShippingMinimum && (
        <p className="cart-summary__shipping-hint">
          Add {formatter.format(freeShippingMinimum - subtotal)} more for free shipping.
        </p>
      )}
      <div className="cart-summary__total">
        <span>{t.cart.total}</span><strong>{formatter.format(total)}</strong>
      </div>
      {onCheckout && (
        <button type="button" className="btn-primary cart-summary__checkout" onClick={onCheckout}>
          {t.cart.checkout}
        </button>
      )}
    </aside>
  );
}
