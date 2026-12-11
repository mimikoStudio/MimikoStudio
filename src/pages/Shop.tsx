import { useMemo, useState } from 'react';
import { Heart, Search, ShoppingBag, SlidersHorizontal } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useI18n } from '../i18n/I18nContext';
import { createWhatsAppLink } from '../lib/supabase';
import { getImageUrl } from '../lib/imageUtils';
import { useProducts, useCategories } from '../hooks/useData';

type SortOption = 'featured' | 'price-ascending' | 'price-descending' | 'newest';

const sortOptions: { value: SortOption; label: string }[] = [
  { value: 'featured', label: 'Featured' },
  { value: 'price-ascending', label: 'Price: Low to High' },
  { value: 'price-descending', label: 'Price: High to Low' },
  { value: 'newest', label: 'Newest' },
];

const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export default function Shop() {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const { addItem, toggleWishlist, isInWishlist } = useCart();
  const { language, t } = useI18n();

  const { categories } = useCategories();
  const { products, loading, error, refetch } = useProducts({
    category: selectedCategory !== 'all' ? selectedCategory : undefined,
    search: searchQuery || undefined,
  });

  const sortedProducts = useMemo(() => [...products].sort((a, b) => {
    if (sortBy === 'price-ascending') return a.price - b.price;
    if (sortBy === 'price-descending') return b.price - a.price;
    if (sortBy === 'newest') return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    return Number(b.is_featured) - Number(a.is_featured);
  }), [products, sortBy]);

  const localized = (english: string, hindi?: string, gujarati?: string) => {
    if (language === 'hi') return hindi || english;
    if (language === 'gu') return gujarati || english;
    return english;
  };

  const handleAddToCart = async (productId: string, productName: string) => {
    const product = products.find((item) => item.id === productId);
    if (!product) return;

    const result = await addItem(product, 1);
    setAnnouncement(result.success
      ? `${t.common.success}: ${productName}`
      : result.message || t.common.error);
  };

  return (
    <main className="shop-page pt-20">
      <section className="shop-hero relative overflow-hidden px-4 py-section text-center sm:px-6 lg:px-8">
        <div className="shop-hero__art" aria-hidden="true" />
        <div className="relative z-10 mx-auto max-w-3xl">
          <span className="font-label text-xs uppercase tracking-[var(--raw-letter-spacing-wide)] text-gold">
            Hand-painted fabric art
          </span>
          <h1 className="mt-4 font-heading text-5xl font-medium text-chocolate sm:text-6xl">
            {t.nav.shop}
          </h1>
          <div className="gold-divider mx-auto mt-6 w-24" aria-hidden="true" />
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-coffee">
            Find a one-of-a-kind piece, carefully painted by hand and made to bring art into your everyday.
          </p>
        </div>
      </section>

      <section className="bg-ivory px-4 py-section sm:px-6 lg:px-8" aria-label="Shop products">
        <div className="mx-auto max-w-7xl">
          <div className="mb-8 flex flex-col gap-3 lg:flex-row">
            <label className="shop-search">
              <Search size={18} aria-hidden="true" />
              <span className="sr-only">{t.nav.search} products</span>
              <input
                type="search"
                placeholder={`${t.nav.search} products...`}
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
              />
            </label>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setShowFilters((visible) => !visible)}
                className="btn-outline shop-filter-toggle lg:hidden"
                aria-expanded={showFilters}
                aria-controls="shop-categories"
              >
                <SlidersHorizontal size={15} aria-hidden="true" />
                Filters
              </button>
              <label className="shop-sort">
                <span className="sr-only">Sort products</span>
                <select
                  value={sortBy}
                  onChange={(event) => setSortBy(event.target.value as SortOption)}
                  className="select-luxury"
                >
                  {sortOptions.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          <div
            id="shop-categories"
            className={`shop-categories${showFilters ? ' shop-categories--expanded' : ''}`}
            role="group"
            aria-label="Filter by category"
          >
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`shop-category-button${selectedCategory === 'all' ? ' is-selected' : ''}`}
              aria-pressed={selectedCategory === 'all'}
            >
              All pieces
            </button>
            {categories.map((category) => (
              <button
                type="button"
                key={category.id}
                onClick={() => setSelectedCategory(category.id)}
                className={`shop-category-button${selectedCategory === category.id ? ' is-selected' : ''}`}
                aria-pressed={selectedCategory === category.id}
              >
                {localized(category.name, category.name_hi, category.name_gu)}
              </button>
            ))}
          </div>

          <p className="sr-only" aria-live="polite">{announcement}</p>

          {loading ? (
            <div className="shop-products-grid" role="status" aria-label={t.common.loading}>
              {Array.from({ length: 8 }, (_, index) => (
                <div key={index} className="product-card__skeleton" />
              ))}
            </div>
          ) : error ? (
            <div className="status-panel" role="alert">
              <p>{t.common.error}. We couldn’t load products right now.</p>
              <button type="button" onClick={() => void refetch()} className="shop-retry-link">
                {t.common.reset}
              </button>
            </div>
          ) : sortedProducts.length === 0 ? (
            <div className="status-panel">
              <p>{t.messages.noResults}</p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('all');
                  setSearchQuery('');
                }}
                className="btn-secondary mt-5"
              >
                View all pieces
              </button>
            </div>
          ) : (
            <div className="shop-products-grid">
              {sortedProducts.map((product) => {
                const image = getImageUrl(product.images?.[0]?.image_url);
                const productName = localized(product.name, product.name_hi, product.name_gu);
                const categoryName = product.category
                  ? localized(product.category.name, product.category.name_hi, product.category.name_gu)
                  : 'Fabric Art';
                const salePrice = product.sale_price;
                const isOnSale = salePrice !== null && salePrice < product.price;
                const price = isOnSale && salePrice !== null ? salePrice : product.price;
                const inWishlist = isInWishlist(product.id);

                return (
                  <article key={product.id} className="shop-product-card">
                    <Link
                      to={`/product/${product.slug}`}
                      className="shop-product-card__image-link"
                      aria-label={`${t.product.viewDetails}: ${productName}`}
                    >
                      <div className="shop-product-card__image">
                        <div className="product-image-placeholder" aria-hidden="true" />
                        {image && (
                          <img
                            src={image}
                            alt={product.images?.[0]?.alt_text || productName}
                            loading="lazy"
                            onError={(event) => event.currentTarget.remove()}
                          />
                        )}
                        {product.is_new_arrival && <span className="shop-product-card__badge">New</span>}
                        {isOnSale && <span className="shop-product-card__badge shop-product-card__badge--sale">Sale</span>}
                      </div>
                    </Link>

                    <div className="shop-product-card__details">
                      <p className="font-label text-xs uppercase tracking-[var(--raw-letter-spacing-caption)] text-gold">{categoryName}</p>
                      <div className="mt-1 flex items-start justify-between gap-2">
                        <h2 className="min-w-0 font-heading text-xl font-medium text-chocolate">
                          <Link to={`/product/${product.slug}`} className="shop-product-card__title">
                            {productName}
                          </Link>
                        </h2>
                        <button
                          type="button"
                          className="shop-wishlist-button"
                          onClick={() => toggleWishlist(product.id)}
                          aria-label={inWishlist ? t.product.removeWishlist : t.product.addWishlist}
                          aria-pressed={inWishlist}
                        >
                          <Heart size={18} aria-hidden="true" className={inWishlist ? 'fill-current' : ''} />
                        </button>
                      </div>

                      <div className="mt-2 flex items-baseline gap-2">
                        <span className="font-label text-base font-medium text-chocolate">{currencyFormatter.format(price)}</span>
                        {isOnSale && (
                          <span className="font-label text-sm text-coffee line-through">{currencyFormatter.format(product.price)}</span>
                        )}
                      </div>

                      {product.colors?.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-2" aria-label={t.product.color}>
                          {product.colors.slice(0, 3).map((color) => (
                            <span key={color} className="shop-color-tag">{color}</span>
                          ))}
                        </div>
                      )}

                      <div className="mt-4 flex gap-2">
                        <button
                          type="button"
                          className="btn-primary shop-add-button"
                          onClick={() => void handleAddToCart(product.id, productName)}
                          disabled={product.stock_quantity <= 0}
                        >
                          <ShoppingBag size={15} aria-hidden="true" />
                          {product.stock_quantity > 0 ? t.product.addToCart : t.product.outOfStock}
                        </button>
                      </div>
                      <a
                        href={createWhatsAppLink(`Hi! I'm interested in: ${productName} (${currencyFormatter.format(price)})`)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="shop-whatsapp-link"
                      >
                        {t.product.inquireOnWhatsApp}
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
