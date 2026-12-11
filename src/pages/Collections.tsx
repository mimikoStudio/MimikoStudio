import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCategories } from '../hooks/useData';
import { getCategoryArtwork, getImageUrl } from '../lib/imageUtils';

const defaultCategories = [
  { id: 'clothing', name: 'Hand-painted clothing', slug: 'clothing', description: 'T-shirts, kurtis, sarees, dupattas, denim jackets & more', image_url: '' },
  { id: 'bags', name: 'Designer bags', slug: 'bags', description: 'Tote bags, canvas bags, slings, pouches & sleeves', image_url: '' },
  { id: 'home-decor', name: 'Home decor', slug: 'home-decor', description: 'Cushion covers, table runners, wall hangings & more', image_url: '' },
  { id: 'accessories', name: 'Fashion accessories', slug: 'accessories', description: 'Hand-painted shoes, caps, scarves & headbands', image_url: '' },
  { id: 'gifts', name: 'Personalized gifts', slug: 'gifts', description: 'Thoughtful, hand-painted keepsakes made for someone special', image_url: '' },
  { id: 'small-creations', name: 'Small creations', slug: 'small-creations', description: 'Scrunchies, hair bows, fabric earrings & keychains', image_url: '' },
];

export default function Collections() {
  const { categories, loading } = useCategories();
  const displayCategories = categories.length > 0 ? categories : defaultCategories;

  return (
    <main className="editorial-page">
      <section className="editorial-hero">
        <div className="editorial-hero__art" aria-hidden="true" />
        <div className="editorial-hero__content">
          <span className="editorial-eyebrow">The Mimiko edit</span>
          <h1>Collections, made by hand.</h1>
          <p>Explore the pieces we paint, stitch, and finish in our studio—each one made to bring a little art into everyday life.</p>
        </div>
      </section>

      <section className="collection-section wrap-content" aria-labelledby="collections-heading">
        <div className="editorial-section-heading">
          <div>
            <span className="editorial-eyebrow">Find your favorite</span>
            <h2 id="collections-heading">Browse by collection</h2>
          </div>
          <Link to="/shop" className="editorial-text-link">Shop everything <ArrowRight size={16} aria-hidden="true" /></Link>
        </div>

        {loading ? (
          <div className="collection-grid" role="status" aria-label="Loading collections">
            {Array.from({ length: 6 }, (_, index) => <div key={index} className="collection-card__skeleton" />)}
          </div>
        ) : (
          <div className="collection-grid">
            {displayCategories.map((category, index) => {
              const imageUrl = getImageUrl(category.image_url);
              return (
                <Link key={category.id} to="/shop" className={`collection-card collection-card--${(index % 3) + 1}`}>
                  <div className="collection-card__image">
                          <img
                            src={imageUrl || getCategoryArtwork(category.slug)}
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
                    <span className="collection-card__number">0{index + 1}</span>
                  </div>
                  <div className="collection-card__body">
                    <h2>{category.name}</h2>
                    <p>{category.description}</p>
                    <span className="collection-card__link">Explore collection <ArrowRight size={15} aria-hidden="true" /></span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      <section className="editorial-callout">
        <div>
          <span className="editorial-eyebrow">A piece that feels like you</span>
          <h2>Have something personal in mind?</h2>
          <p>Share your idea with our artists and we’ll help turn it into a one-of-a-kind creation.</p>
        </div>
        <Link to="/custom-creations" className="btn-primary">Start a custom creation</Link>
      </section>
    </main>
  );
}
