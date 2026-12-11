import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import HeroCarousel from '../components/HeroCarousel';
import { useProducts } from '../hooks/useData';
import { getImageUrl } from '../lib/imageUtils';

const studioCategories = [
  { title: 'Wearable art', description: 'Clothing painted one brushstroke at a time.' },
  { title: 'Bags & accessories', description: 'Everyday pieces made unmistakably yours.' },
  { title: 'Custom creations', description: 'A personal idea, brought to life by hand.' },
];

const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export default function Home() {
  const { products, loading, error } = useProducts({ limit: 4 });

  return (
    <main className="overflow-hidden bg-ivory">
      <HeroCarousel />

      <section className="px-4 py-section text-center sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl">
          <span className="font-label text-xs uppercase tracking-[var(--raw-letter-spacing-wide)] text-gold">A little about our studio</span>
          <h2 className="mt-4 font-heading text-4xl font-medium text-chocolate sm:text-5xl">
            Made slowly. Made to be loved.
          </h2>
          <div className="gold-divider mx-auto mt-6 w-24" aria-hidden="true" />
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-coffee">
            At Mimiko Studio, fabric becomes a canvas. Each piece is painted by hand in small batches,
            bringing thoughtful detail and a touch of everyday artistry to the things you wear and use.
          </p>
        </div>
      </section>

      <section className="bg-cream px-4 py-section sm:px-6 lg:px-8" aria-labelledby="fresh-from-studio">
        <div className="mx-auto max-w-7xl">
          <div className="mb-10 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="font-label text-xs uppercase tracking-[var(--raw-letter-spacing-wide)] text-gold">Made by hand, just for you</span>
              <h2 id="fresh-from-studio" className="mt-3 font-heading text-4xl font-medium text-chocolate sm:text-5xl">
                Fresh from the studio
              </h2>
            </div>
            <Link to="/shop" className="btn-outline group self-start sm:self-auto">
              View all pieces
              <ArrowRight size={15} className="ml-2 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6" aria-label="Loading products">
              {Array.from({ length: 4 }, (_, index) => (
                <div key={index} className="product-card__skeleton" />
              ))}
            </div>
          ) : error ? (
            <div className="status-panel" role="alert">
              <p>We couldn’t load the latest pieces right now.</p>
              <Link to="/shop" className="mt-3 inline-flex items-center gap-2 font-label text-sm text-gold">
                Browse the shop <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          ) : products.length === 0 ? (
            <div className="status-panel">
              <p>New handmade pieces are on their way.</p>
              <Link to="/shop" className="mt-3 inline-flex items-center gap-2 font-label text-sm text-gold">
                Explore the shop <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
              {products.map((product) => {
                const image = getImageUrl(product.images?.[0]?.image_url);
                const price = product.sale_price ?? product.price;

                return (
                  <Link
                    key={product.id}
                    to={`/product/${product.slug}`}
                    className="home-product-card group"
                  >
                    <div className="home-product-card__image">
                      <div className="product-image-placeholder" aria-hidden="true" />
                      {image && (
                        <img
                          src={image}
                          alt={product.images?.[0]?.alt_text || product.name}
                          loading="lazy"
                          onError={(event) => event.currentTarget.remove()}
                        />
                      )}
                      {product.is_new_arrival && <span className="home-product-card__badge">New</span>}
                    </div>
                    <div className="pt-4">
                      <h3 className="font-heading text-xl font-medium text-chocolate transition-colors group-hover:text-gold">
                        {product.name}
                      </h3>
                      <p className="mt-1 font-label text-sm text-coffee">{currencyFormatter.format(price)}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <section className="px-4 py-section sm:px-6 lg:px-8" aria-labelledby="find-your-piece">
        <div className="mx-auto max-w-7xl">
          <div className="mb-10 text-center">
            <span className="font-label text-xs uppercase tracking-[var(--raw-letter-spacing-wide)] text-gold">Made for your kind of everyday</span>
            <h2 id="find-your-piece" className="mt-3 font-heading text-4xl font-medium text-chocolate sm:text-5xl">
              Find your kind of art
            </h2>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {studioCategories.map((category, index) => (
              <Link
                key={category.title}
                to={index === 2 ? '/custom-creations' : '/collections'}
                className={`studio-category-card studio-category-card--${index + 1}`}
              >
                <span className="font-label text-xs uppercase tracking-[var(--raw-letter-spacing-label)] text-gold">0{index + 1}</span>
                <h3 className="mt-8 font-heading text-3xl font-medium text-chocolate">{category.title}</h3>
                <p className="mt-2 max-w-xs text-sm leading-relaxed text-coffee">{category.description}</p>
                <span className="mt-6 inline-flex items-center gap-2 font-label text-xs uppercase tracking-[var(--raw-letter-spacing-label)] text-chocolate">
                  Discover <ArrowRight size={14} aria-hidden="true" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
