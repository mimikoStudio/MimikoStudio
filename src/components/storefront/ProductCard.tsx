import { useState } from 'react';
import { Heart, ShoppingBag } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useI18n } from '../../i18n/I18nContext';
import { createWhatsAppLink } from '../../lib/supabase';
import { getCategoryArtwork, getImageUrl } from '../../lib/imageUtils';
import type { Product } from '../../types';

interface ProductCardProps {
  product: Product;
  showWhatsApp?: boolean;
}

export default function ProductCard({ product, showWhatsApp = false }: ProductCardProps) {
  const { language, t } = useI18n();
  const { addItem, toggleWishlist, isInWishlist } = useCart();
  const [announcement, setAnnouncement] = useState('');
  const images = [...(product.images || [])].sort((a, b) => a.display_order - b.display_order);
  const image = getImageUrl(images[0]?.image_url);
  const fallbackImage = getCategoryArtwork(product.category?.slug);
  const productName = language === 'hi'
    ? product.name_hi || product.name
    : language === 'gu'
      ? product.name_gu || product.name
      : product.name;
  const categoryName = product.category
    ? language === 'hi'
      ? product.category.name_hi || product.category.name
      : language === 'gu'
        ? product.category.name_gu || product.category.name
        : product.category.name
    : '';
  const price = product.sale_price !== null && product.sale_price < product.price
    ? product.sale_price
    : product.price;
  const isOnSale = price < product.price;
  const formatter = new Intl.NumberFormat(
    language === 'hi' ? 'hi-IN' : language === 'gu' ? 'gu-IN' : 'en-IN',
    { style: 'currency', currency: 'INR', maximumFractionDigits: 0 },
  );
  const isWishlisted = isInWishlist(product.id);

  const handleQuickAdd = async () => {
    const result = await addItem(product, 1);
    setAnnouncement(result.success
      ? `${productName} ${t.common.success.toLowerCase()}`
      : result.message || t.common.error);
  };

  const handleWishlist = async () => {
    const result = await toggleWishlist(product.id);
    setAnnouncement(result.success
      ? `${productName} ${isWishlisted ? 'removed from' : 'added to'} favorites`
      : result.message || t.common.error);
  };

  return (
    <article className="product-card">
      <div className="product-card__media">
        <Link to={`/product/${product.slug}`} className="product-card__image-link" aria-label={`${t.product.viewDetails}: ${productName}`}>
          <div className="product-card__image">
            <img
              src={image || fallbackImage}
              alt={image ? images[0]?.alt_text || productName : ''}
              loading="lazy"
              onError={(event) => {
                if (event.currentTarget.dataset.fallbackAttempted) {
                  event.currentTarget.remove();
                  return;
                }
                event.currentTarget.dataset.fallbackAttempted = 'true';
                event.currentTarget.src = fallbackImage;
              }}
            />
          </div>
        </Link>

        <div className="product-card__badges">
          {isOnSale ? (
            <span className="product-card__badge product-card__badge--sale">{t.product.sale}</span>
          ) : product.is_featured ? (
            <span className="product-card__badge product-card__badge--studio">{t.product.studioPick}</span>
          ) : product.is_new_arrival ? (
            <span className="product-card__badge">{t.product.newArrival}</span>
          ) : null}
        </div>

        <button
          type="button"
          className="product-card__wishlist"
          onClick={() => void handleWishlist()}
          aria-label={isWishlisted ? t.product.removeWishlist : t.product.addWishlist}
          aria-pressed={isWishlisted}
        >
          <Heart size={17} aria-hidden="true" className={isWishlisted ? 'fill-current' : ''} />
        </button>

        <button
          type="button"
          className="product-card__quick-add"
          onClick={() => void handleQuickAdd()}
          disabled={product.stock_quantity <= 0}
          aria-label={product.stock_quantity > 0 ? `${t.product.addToCart}: ${productName}` : `${productName}: ${t.product.outOfStock}`}
        >
          <ShoppingBag size={15} aria-hidden="true" />
          <span>{product.stock_quantity > 0 ? t.product.addToCart : t.product.outOfStock}</span>
        </button>
      </div>

      <div className="product-card__details">
        {categoryName && <p className="product-card__category">{categoryName}</p>}
        <div className="product-card__title-row">
          <h2><Link to={`/product/${product.slug}`}>{productName}</Link></h2>
          <span className="product-card__price">{formatter.format(price)}</span>
        </div>
        {isOnSale && <p className="product-card__was-price">{formatter.format(product.price)}</p>}
        {showWhatsApp && (
          <a
            href={createWhatsAppLink(`Hi! I'm interested in: ${productName} (${formatter.format(price)})`)}
            target="_blank"
            rel="noopener noreferrer"
            className="product-card__inquiry"
          >
            {t.product.inquireOnWhatsApp}
          </a>
        )}
      </div>
      <p className="sr-only" aria-live="polite">{announcement}</p>
    </article>
  );
}
