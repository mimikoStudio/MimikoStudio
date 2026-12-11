import { ArrowRight, Brush, PackageCheck, Sparkles, Truck } from 'lucide-react';
import { Link } from 'react-router-dom';
import HeroCarousel from '../components/HeroCarousel';
import ProductCard from '../components/storefront/ProductCard';
import { useSiteSettings } from '../context/SiteSettingsContext';
import { useI18n } from '../i18n/I18nContext';
import { useCategories, useProducts } from '../hooks/useData';
import { getCategoryArtwork, getImageUrl } from '../lib/imageUtils';

export default function Home() {
  const { theme, settings } = useSiteSettings();
  const { language, t } = useI18n();
  const { products, loading, error } = useProducts({ limit: 8 });
  const { categories } = useCategories();
  const design = theme.home_design || 'atelier';
  const leadProduct = products.find((product) => product.is_featured && product.images?.[0]?.image_url)
    || products.find((product) => product.images?.[0]?.image_url);
  const heroImage = (leadProduct?.images?.[0]?.image_url
    ? getImageUrl(leadProduct.images[0].image_url)
    : null) || getCategoryArtwork('bags');
  const activeCategories = categories.filter((category) => category.is_active !== false).slice(0, 4);
  const fallbackCategories = [
    { title: t.home.wearableArt, description: t.home.wearableArtDescription, href: '/collections', image: getCategoryArtwork('clothing') },
    { title: t.home.bagsAccessories, description: t.home.bagsAccessoriesDescription, href: '/collections', image: getCategoryArtwork('bags') },
    { title: t.home.personalGifts, description: t.home.personalGiftsDescription, href: '/shop', image: getCategoryArtwork('gifts') },
    { title: t.home.customCreations, description: t.home.customCreationsDescription, href: '/custom-creations', image: getCategoryArtwork('home-decor') },
  ];

  return (
    <main className={`home-page home-page--${design}`} data-home-design={design}>
      <HeroCarousel
        featureImage={{
          src: heroImage,
          alt: leadProduct?.images?.[0]?.alt_text || leadProduct?.name || 'Hand-painted fabric artwork in the Mimiko Studio atelier',
        }}
      />

      <section className="home-promises" aria-label="The Mimiko Studio promise">
        <div className="home-promises__inner">
          <div><Brush aria-hidden="true" /><span>{t.home.promiseHandPainted}</span></div>
          <div><Sparkles aria-hidden="true" /><span>{t.home.promiseSmallBatch}</span></div>
          <div><PackageCheck aria-hidden="true" /><span>{t.home.promisePersonal}</span></div>
          <div><Truck aria-hidden="true" /><span>{t.home.promiseDelivery}</span></div>
        </div>
      </section>

      <section className="home-categories section-shell" aria-labelledby="home-categories-title">
        <header className="home-section-heading">
          <div>
            <p className="home-eyebrow">{t.home.categoriesEyebrow}</p>
            <h2 id="home-categories-title">{t.home.categoriesTitle}</h2>
          </div>
          <Link to="/collections" className="home-text-link">
            {t.home.allCollections} <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </header>

        <div className="home-category-grid">
          {activeCategories.length > 0
            ? activeCategories.map((category, index) => {
              const fallbackImage = products[index]?.images?.[0]?.image_url;
              const image = getImageUrl(category.image_url || fallbackImage) || getCategoryArtwork(category.slug);
              const categoryName = language === 'hi'
                ? category.name_hi || category.name
                : language === 'gu'
                  ? category.name_gu || category.name
                  : category.name;
              const categoryDescription = language === 'hi'
                ? category.description_hi || category.description
                : language === 'gu'
                  ? category.description_gu || category.description
                  : category.description;
              return (
                <Link
                  key={category.id}
                  to={`/shop?category=${encodeURIComponent(category.id)}`}
                  className={`home-category-card home-category-card--${index + 1}`}
                >
                  {image && (
                    <img
                      src={image}
                      alt=""
                      loading="lazy"
                      data-fallback-src={getCategoryArtwork(category.slug)}
                      onError={(event) => {
                        if (event.currentTarget.dataset.fallbackAttempted) {
                          event.currentTarget.remove();
                          return;
                        }
                        event.currentTarget.dataset.fallbackAttempted = 'true';
                        event.currentTarget.src = event.currentTarget.dataset.fallbackSrc || getCategoryArtwork(category.slug);
                      }}
                    />
                  )}
                  <span className="home-category-card__shade" aria-hidden="true" />
                  <span className="home-category-card__copy">
                    <span>{String(index + 1).padStart(2, '0')} / {t.home.discover}</span>
                    <strong>{categoryName}</strong>
                    <span>{categoryDescription}</span>
                    <span className="home-category-card__link">{t.home.discover} <ArrowRight size={15} aria-hidden="true" /></span>
                  </span>
                </Link>
              );
            })
            : fallbackCategories.map((category, index) => {
              const image = getImageUrl(products[index]?.images?.[0]?.image_url) || category.image;
              return (
                <Link
                  key={category.title}
                  to={category.href}
                  className={`home-category-card home-category-card--${index + 1}`}
                >
                  {image && (
                    <img
                      src={image}
                      alt=""
                      loading="lazy"
                      data-fallback-src={category.image}
                      onError={(event) => {
                        if (event.currentTarget.dataset.fallbackAttempted) {
                          event.currentTarget.remove();
                          return;
                        }
                        event.currentTarget.dataset.fallbackAttempted = 'true';
                        event.currentTarget.src = event.currentTarget.dataset.fallbackSrc || category.image;
                      }}
                    />
                  )}
                  <span className="home-category-card__shade" aria-hidden="true" />
                  <span className="home-category-card__copy">
                    <span>{String(index + 1).padStart(2, '0')} / {t.home.discover}</span>
                    <strong>{category.title}</strong>
                    <span>{category.description}</span>
                    <span className="home-category-card__link">{t.home.discover} <ArrowRight size={15} aria-hidden="true" /></span>
                  </span>
                </Link>
              );
            })}
        </div>
      </section>

      <section className="home-products section-shell" aria-labelledby="fresh-from-studio">
        <header className="home-section-heading">
          <div>
            <p className="home-eyebrow">{t.home.freshEyebrow}</p>
            <h2 id="fresh-from-studio">{t.home.freshTitle}</h2>
          </div>
          <Link to="/shop" className="home-text-link">
            {t.home.shopAll} <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </header>

        {loading ? (
          <div className="home-product-grid" role="status" aria-label="Loading products">
            {Array.from({ length: 4 }, (_, index) => <div key={index} className="product-card__skeleton" />)}
          </div>
        ) : error ? (
          <div className="status-panel" role="alert">
            <p>{t.home.productsLoadError}</p>
            <Link to="/shop" className="home-text-link">{t.home.browseShop} <ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
        ) : products.length === 0 ? (
          <div className="status-panel">
            <p>{t.home.noProducts}</p>
            <Link to="/shop" className="home-text-link">{t.home.exploreShop} <ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
        ) : (
          <div className="home-product-grid">
            {products.slice(0, 4).map((product) => <ProductCard key={product.id} product={product} />)}
          </div>
        )}
      </section>

      <section className="home-story section-shell" aria-labelledby="home-story-title">
        <div className="home-story__image">
          {heroImage && (
            <img
              src={heroImage}
              alt={leadProduct?.images?.[0]?.alt_text || leadProduct?.name || 'Hand-painted fabric artwork in the Mimiko Studio atelier'}
              loading="lazy"
              onError={(event) => {
                if (event.currentTarget.dataset.fallbackAttempted) {
                  event.currentTarget.remove();
                  return;
                }
                event.currentTarget.dataset.fallbackAttempted = 'true';
                event.currentTarget.src = getCategoryArtwork('bags');
              }}
            />
          )}
        </div>
        <div className="home-story__copy">
          <p className="home-eyebrow">{t.home.aboutEyebrow}</p>
          <h2 id="home-story-title">{t.home.storyTitle}<br />{t.home.storyTitleSecond}</h2>
          <p>
            {t.home.storyDescription.replace('{studio}', settings.site_name)}
          </p>
          <Link to="/our-story" className="btn-primary">
            {t.home.meetStudio} <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </section>

      <section className="home-custom" aria-labelledby="home-custom-title">
        <div className="home-custom__inner">
          <p className="home-eyebrow">{t.home.customEyebrow}</p>
          <h2 id="home-custom-title">{t.home.customTitle}</h2>
          <p>{t.home.customDescription}</p>
          <Link to="/custom-creations" className="btn-primary">
            {t.home.customCta} <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </section>
    </main>
  );
}
