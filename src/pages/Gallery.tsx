import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { GalleryCategory, GalleryImage } from '../lib/contentService';

export default function Gallery() {
  const [categories, setCategories] = useState<GalleryCategory[]>([]);
  const [images, setImages] = useState<GalleryImage[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryCount, setRetryCount] = useState(0);
  const [selectedImage, setSelectedImage] = useState<GalleryImage | null>(null);

  useEffect(() => {
    let active = true;

    async function loadGallery() {
      setLoading(true);
      setError('');

      try {
        const categoryQuery = supabase
          .from('gallery_categories')
          .select('*')
          .eq('is_active', true)
          .order('display_order', { ascending: true });

        let imageQuery = supabase
          .from('gallery_images')
          .select('*, gallery_categories(*)')
          .eq('is_active', true)
          .order('display_order', { ascending: true });

        if (selectedCategory !== 'all') imageQuery = imageQuery.eq('category_id', selectedCategory);

        const [categoryResult, imageResult] = await Promise.all([categoryQuery, imageQuery]);
        if (categoryResult.error) throw categoryResult.error;
        if (imageResult.error) throw imageResult.error;

        if (active) {
          setCategories(categoryResult.data || []);
          setImages(imageResult.data || []);
        }
      } catch (loadError) {
        console.error('Error loading gallery:', loadError);
        if (active) setError(loadError instanceof Error ? loadError.message : 'Unable to load the gallery.');
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadGallery();
    return () => {
      active = false;
    };
  }, [selectedCategory, retryCount]);

  useEffect(() => {
    if (!selectedImage) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelectedImage(null);
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        if (images.length === 0) return;
        event.preventDefault();
        const currentIndex = images.findIndex((image) => image.id === selectedImage.id);
        const offset = event.key === 'ArrowRight' ? 1 : -1;
        const nextIndex = (currentIndex + offset + images.length) % images.length;
        setSelectedImage(images[nextIndex] || null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [images, selectedImage]);

  const selectCategory = (categoryId: string) => {
    setSelectedImage(null);
    setSelectedCategory(categoryId);
  };

  const openImage = (image: GalleryImage) => setSelectedImage(image);

  return (
    <main className="editorial-page gallery-page">
      <section className="editorial-hero">
        <div className="editorial-hero__art" aria-hidden="true" />
        <div className="editorial-hero__content">
          <span className="editorial-eyebrow">A glimpse into the studio</span>
          <h1>Made by hand. Made to be seen.</h1>
          <p>Every piece holds a little story. Explore the colors, details, and small moments behind our fabric art.</p>
        </div>
      </section>

      <section className="gallery-section wrap-content" aria-labelledby="gallery-heading">
        <div className="editorial-section-heading">
          <div>
            <span className="editorial-eyebrow">The work, up close</span>
            <h2 id="gallery-heading">Studio gallery</h2>
          </div>
        </div>

        <div className="gallery-categories" role="group" aria-label="Filter gallery by category">
          <button
            type="button"
            className={`shop-category-button${selectedCategory === 'all' ? ' is-selected' : ''}`}
            onClick={() => selectCategory('all')}
            aria-pressed={selectedCategory === 'all'}
          >
            All work
          </button>
          {categories.map((category) => (
            <button
              type="button"
              key={category.id}
              className={`shop-category-button${selectedCategory === category.id ? ' is-selected' : ''}`}
              onClick={() => selectCategory(category.id)}
              aria-pressed={selectedCategory === category.id}
            >
              {category.name}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="gallery-grid" role="status" aria-label="Loading gallery">
            {Array.from({ length: 8 }, (_, index) => <div key={index} className="gallery-card__skeleton" />)}
          </div>
        ) : error ? (
          <div className="status-panel" role="alert">
            <p>We couldn’t load the gallery right now.</p>
            <button type="button" className="btn-secondary mt-4" onClick={() => setRetryCount((count) => count + 1)}>
              Try again
            </button>
          </div>
        ) : images.length === 0 ? (
          <div className="status-panel">
            <p>No studio images are available in this collection yet.</p>
          </div>
        ) : (
          <div className="gallery-grid">
            {images.map((image, index) => (
              <button
                type="button"
                key={image.id}
                className={`gallery-card gallery-card--${(index % 3) + 1}`}
                onClick={() => openImage(image)}
                aria-label={`View ${image.title || image.alt_text || `studio image ${index + 1}`}`}
              >
                <span className="gallery-card__image">
                  <img
                    src={image.image_url}
                    alt={image.alt_text || image.title || 'Hand-painted fabric art'}
                    loading="lazy"
                  />
                  {image.is_featured && <span className="gallery-card__badge">Studio favorite</span>}
                </span>
                {(image.title || image.description) && (
                  <span className="gallery-card__caption">
                    {image.title && <strong>{image.title}</strong>}
                    {image.description && <span>{image.description}</span>}
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
      </section>

      {selectedImage && (
        <div
          className="gallery-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={selectedImage.title || selectedImage.alt_text || 'Gallery image'}
          onClick={() => setSelectedImage(null)}
        >
          <button type="button" className="gallery-lightbox__close" onClick={() => setSelectedImage(null)} aria-label="Close image viewer">
            <X size={22} aria-hidden="true" />
          </button>
          {images.length > 1 && (
            <>
              <button
                type="button"
                className="gallery-lightbox__arrow gallery-lightbox__arrow--previous"
                onClick={(event) => {
                  event.stopPropagation();
                  const index = images.findIndex((image) => image.id === selectedImage.id);
                  setSelectedImage(images[(index - 1 + images.length) % images.length]);
                }}
                aria-label="Previous image"
              >
                <ChevronLeft size={24} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="gallery-lightbox__arrow gallery-lightbox__arrow--next"
                onClick={(event) => {
                  event.stopPropagation();
                  const index = images.findIndex((image) => image.id === selectedImage.id);
                  setSelectedImage(images[(index + 1) % images.length]);
                }}
                aria-label="Next image"
              >
                <ChevronRight size={24} aria-hidden="true" />
              </button>
            </>
          )}
          <figure className="gallery-lightbox__figure" onClick={(event) => event.stopPropagation()}>
            <img src={selectedImage.image_url} alt={selectedImage.alt_text || selectedImage.title || 'Hand-painted fabric art'} />
            {(selectedImage.title || selectedImage.description) && (
              <figcaption>
                {selectedImage.title && <strong>{selectedImage.title}</strong>}
                {selectedImage.description && <span>{selectedImage.description}</span>}
              </figcaption>
            )}
          </figure>
        </div>
      )}
    </main>
  );
}
