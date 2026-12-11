import { useCallback, useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { getImageUrl } from '../lib/imageUtils';

interface Collection {
  id: string;
  name: string;
  slug: string;
  short_description?: string;
  long_description?: string;
  cover_image_url?: string;
  background_image_url?: string;
  button_text?: string;
  button_url?: string;
  display_order: number;
  is_featured: boolean;
  is_active: boolean;
}

export default function SignatureCollections() {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  const loadCollections = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data, error: queryError } = await supabase
        .from('collections')
        .select('*')
        .eq('is_active', true)
        .order('display_order', { ascending: true });
      if (queryError) throw queryError;
      setCollections(data || []);
    } catch (loadError) {
      console.error('Error loading collections:', loadError);
      setError(loadError instanceof Error ? loadError.message : 'Unable to load collections.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCollections();
  }, [loadCollections, retryCount]);

  return (
    <main className="editorial-page">
      <section className="editorial-hero">
        <div className="editorial-hero__art" aria-hidden="true" />
        <div className="editorial-hero__content">
          <span className="editorial-eyebrow">Studio stories</span>
          <h1>Signature collections.</h1>
          <p>Thoughtful edits from the studio, bringing our favorite themes and hand-painted pieces together.</p>
        </div>
      </section>

      <section className="collection-section wrap-content" aria-labelledby="signature-collections-heading">
        <div className="editorial-section-heading">
          <div>
            <span className="editorial-eyebrow">Curated with care</span>
            <h2 id="signature-collections-heading">Made to inspire</h2>
          </div>
          <Link to="/collections" className="editorial-text-link">Browse all categories <ArrowRight size={16} aria-hidden="true" /></Link>
        </div>

        {loading ? (
          <div className="collection-grid" role="status" aria-label="Loading collections">
            {Array.from({ length: 3 }, (_, index) => <div key={index} className="collection-card__skeleton" />)}
          </div>
        ) : error ? (
          <div className="status-panel" role="alert">
            <p>We couldn’t load the signature collections.</p>
            <button type="button" className="btn-secondary mt-4" onClick={() => setRetryCount((count) => count + 1)}>
              Try again
            </button>
          </div>
        ) : collections.length === 0 ? (
          <div className="status-panel">
            <p>New signature collections are on their way.</p>
            <Link to="/shop" className="editorial-text-link">Explore the shop <ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
        ) : (
          <div className="collection-grid">
            {collections.map((collection, index) => {
              const imageUrl = getImageUrl(collection.cover_image_url);
              const content = (
                <>
                  <div className="collection-card__image">
                    <div className="product-image-placeholder" aria-hidden="true" />
                    {imageUrl && <img src={imageUrl} alt={collection.name} loading="lazy" onError={(event) => event.currentTarget.remove()} />}
                    {collection.is_featured && <span className="collection-card__number">Studio pick</span>}
                  </div>
                  <div className="collection-card__body">
                    <h2>{collection.name}</h2>
                    {collection.short_description && <p>{collection.short_description}</p>}
                    <span className="collection-card__link">
                      {collection.button_text || 'Explore collection'} <ArrowRight size={15} aria-hidden="true" />
                    </span>
                  </div>
                </>
              );

              if (collection.button_url?.startsWith('http')) {
                return (
                  <a
                    key={collection.id}
                    href={collection.button_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`collection-card collection-card--${(index % 3) + 1}`}
                  >
                    {content}
                  </a>
                );
              }

              return (
                <Link
                  key={collection.id}
                  to={collection.button_url || '/shop'}
                  className={`collection-card collection-card--${(index % 3) + 1}`}
                >
                  {content}
                </Link>
              );
            })}
          </div>
        )}
      </section>

      <section className="editorial-callout">
        <div>
          <span className="editorial-eyebrow">Your idea, our artistry</span>
          <h2>Make something personal.</h2>
          <p>Tell us what you’re imagining and we’ll work together to create a piece that feels like yours.</p>
        </div>
        <Link to="/custom-creations" className="btn-primary">Create something custom</Link>
      </section>
    </main>
  );
}
