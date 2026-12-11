import { useEffect, useMemo, useState } from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { useI18n } from '../i18n/I18nContext';
import { useProducts, useCategories } from '../hooks/useData';
import ProductCard from '../components/storefront/ProductCard';

type SortOption = 'featured' | 'price-ascending' | 'price-descending' | 'newest';

const sortOptions: { value: SortOption; label: string }[] = [
  { value: 'featured', label: 'Featured' },
  { value: 'price-ascending', label: 'Price: Low to High' },
  { value: 'price-descending', label: 'Price: High to Low' },
  { value: 'newest', label: 'Newest' },
];

export default function Shop() {
  const [searchParams] = useSearchParams();
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || 'all');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [searchQuery, setSearchQuery] = useState(searchParams.get('search') || '');
  const [showFilters, setShowFilters] = useState(false);
  const { language, t } = useI18n();

  const { categories } = useCategories();
  const { products, loading, error, refetch } = useProducts({
    category: selectedCategory !== 'all' ? selectedCategory : undefined,
    search: searchQuery || undefined,
  });

  useEffect(() => {
    setSelectedCategory(searchParams.get('category') || 'all');
    setSearchQuery(searchParams.get('search') || '');
  }, [searchParams]);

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

          {loading ? (
            <div className="shop-products-grid" role="status" aria-label={t.common.loading}>
              {Array.from({ length: 8 }, (_, index) => (
                <div key={index} className="product-card__skeleton" />
              ))}
            </div>
          ) : error ? (
            <div className="status-panel" role="alert">
              <p>{error || `${t.common.error}. We couldn’t load products right now.`}</p>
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
              {sortedProducts.map((product) => <ProductCard key={product.id} product={product} showWhatsApp />)}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
