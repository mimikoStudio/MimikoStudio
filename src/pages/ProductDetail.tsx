import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Heart,
  MessageCircle,
  Minus,
  Plus,
  RotateCcw,
  Share2,
  Shield,
  ShoppingBag,
  Star,
  Truck,
  ZoomIn,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { createWhatsAppLink, supabase } from '../lib/supabase';
import FabricImageViewer from '../components/FabricImageViewer';
import { useI18n } from '../i18n/I18nContext';
import { getCategoryArtwork } from '../lib/imageUtils';
import type { Product } from '../types';

type ProductTab = 'description' | 'details' | 'reviews' | 'shipping';

const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

function getProductImageUrl(imageUrl: string | null | undefined, categorySlug?: string): string {
  const fallback = getCategoryArtwork(categorySlug);
  if (!imageUrl) return fallback;
  if (imageUrl.startsWith('data:') || imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
    return imageUrl;
  }

  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
  if (!supabaseUrl) return fallback;
  const bucketName = imageUrl.startsWith('gallery/') ? 'website-content' : 'product-images';
  return `${supabaseUrl}/storage/v1/object/public/${bucketName}/${imageUrl}`;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Unable to load this product.';
}

export default function ProductDetail() {
  const { slug } = useParams<{ slug: string }>();
  const { addItem, toggleWishlist, isInWishlist } = useCart();
  const { language, t } = useI18n();
  const [product, setProduct] = useState<Product | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [relatedError, setRelatedError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [isViewerOpen, setIsViewerOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<ProductTab>('description');
  const [cartMessage, setCartMessage] = useState('');
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const [rating, setRating] = useState({ average: 0, count: 0 });
  const relatedGridRef = useRef<HTMLDivElement>(null);

  const localized = (english: string, hindi?: string, gujarati?: string) => {
    if (language === 'hi') return hindi || english;
    if (language === 'gu') return gujarati || english;
    return english;
  };

  useEffect(() => {
    let active = true;

    async function fetchProduct() {
      if (!slug) {
        setProduct(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      setLoadError('');
      setProduct(null);
      setRelatedProducts([]);
      setSelectedImage(0);
      setSelectedSize('');
      setSelectedColor('');
      setQuantity(1);

      try {
        let { data, error } = await supabase
          .from('products')
          .select('*, images:product_images(*), category:categories(*)')
          .eq('slug', slug)
          .eq('is_published', true)
          .maybeSingle();

        if (error) throw error;

        if (!data) {
          const result = await supabase
            .from('products')
            .select('*, images:product_images(*), category:categories(*)')
            .ilike('slug', slug)
            .eq('is_published', true)
            .maybeSingle();
          data = result.data;
          error = result.error;
          if (error) throw error;
        }

        if (!data) {
          const result = await supabase
            .from('products')
            .select('*, images:product_images(*), category:categories(*)')
            .ilike('name', slug.replace(/-/g, ' '))
            .eq('is_published', true)
            .maybeSingle();
          data = result.data;
          error = result.error;
          if (error) throw error;
        }

        if (active) {
          setProduct(data);
          setRelatedError(false);
        }
      } catch (error) {
        console.error('Error fetching product:', error);
        if (active) setLoadError(errorMessage(error));
      } finally {
        if (active) setLoading(false);
      }
    }

    void fetchProduct();
    return () => {
      active = false;
    };
  }, [slug, retryCount]);

  useEffect(() => {
    if (!product?.category_id) return;
    let active = true;
    const categoryId = product.category_id;
    const productId = product.id;

    async function fetchRelatedProducts() {
      try {
        const { data, error } = await supabase
          .from('products')
          .select('*, images:product_images(*), category:categories(*)')
          .eq('category_id', categoryId)
          .eq('is_published', true)
          .neq('id', productId)
          .limit(8);
        if (error) throw error;
        if (active) setRelatedProducts(data || []);
      } catch (error) {
        console.error('Error fetching related products:', error);
        if (active) setRelatedError(true);
      }
    }

    void fetchRelatedProducts();
    return () => {
      active = false;
    };
  }, [product]);

  useEffect(() => {
    if (!product) return;
    let active = true;
    const fetchRating = async () => {
      const { data, error } = await supabase
        .from('reviews')
        .select('rating')
        .eq('product_id', product.id)
        .eq('is_approved', true);
      if (error) {
        console.error('Unable to load product rating:', error);
        return;
      }
      if (!active) return;
      const ratings = data || [];
      setRating({
        average: ratings.length
          ? ratings.reduce((total, review) => total + review.rating, 0) / ratings.length
          : 0,
        count: ratings.length,
      });
    };
    void fetchRating();
    return () => {
      active = false;
    };
  }, [product]);

  const handleAddToCart = async () => {
    if (!product) return;
    setIsAddingToCart(true);
    setCartMessage('');
    try {
      const result = await addItem(product, quantity, selectedSize, selectedColor);
      setCartMessage(result.success ? t.common.success : result.message || t.common.error);
    } catch (error) {
      console.error('Error adding product to cart:', error);
      setCartMessage(errorMessage(error));
    } finally {
      setIsAddingToCart(false);
    }
  };

  const handleShare = async () => {
    if (!product) return;
    try {
      if (navigator.share) {
        await navigator.share({
          title: product.name,
          text: `Check out ${product.name} - ${currencyFormatter.format(product.sale_price ?? product.price)}`,
          url: window.location.href,
        });
        return;
      }

      if (!navigator.clipboard) {
        setCartMessage(t.common.error);
        return;
      }
      await navigator.clipboard.writeText(window.location.href);
      setCartMessage('Link copied to clipboard.');
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      console.error('Error sharing product:', error);
      setCartMessage(t.common.error);
    }
  };

  if (loading) {
    return (
      <main className="product-page product-page--state" role="status" aria-label={t.common.loading}>
        <div className="spinner-luxury" />
      </main>
    );
  }

  if (loadError) {
    return (
      <main className="product-page product-page--state">
        <div className="product-state-card" role="alert">
          <h1 className="font-heading text-3xl text-chocolate">{t.common.error}</h1>
          <p className="mt-3 text-coffee">{t.messages.serverError}</p>
          <button type="button" className="btn-primary mt-6" onClick={() => setRetryCount((count) => count + 1)}>
            Try again
          </button>
        </div>
      </main>
    );
  }

  if (!product) {
    return (
      <main className="product-page product-page--state">
        <div className="product-state-card">
          <span className="product-state-mark" aria-hidden="true">?</span>
          <h1 className="mt-4 font-heading text-3xl text-chocolate">{t.messages.notFound}</h1>
          <p className="mt-3 text-coffee">This piece may have sold or moved from the collection.</p>
          <Link to="/shop" className="btn-primary mt-6">{t.common.back} to shop</Link>
        </div>
      </main>
    );
  }

  const images = [...(product.images || [])].sort((a, b) => a.display_order - b.display_order);
  const activeImage = images[selectedImage];
  const salePrice = product.sale_price;
  const hasDiscount = salePrice !== null && salePrice < product.price;
  const currentPrice = hasDiscount && salePrice !== null ? salePrice : product.price;
  const discountPercent = hasDiscount ? Math.round(((product.price - currentPrice) / product.price) * 100) : 0;
  const productName = localized(product.name, product.name_hi, product.name_gu);
  const description = localized(product.description, product.description_hi, product.description_gu);
  const categoryName = product.category
    ? localized(product.category.name, product.category.name_hi, product.category.name_gu)
    : 'Fabric Art';
  const isWishlisted = isInWishlist(product.id);
  const handleWishlist = async () => {
    const result = await toggleWishlist(product.id);
    if (!result.success) setCartMessage(result.message || t.common.error);
  };
  const tabs: { id: ProductTab; label: string }[] = [
    { id: 'description', label: t.product.description },
    { id: 'details', label: t.product.details },
    { id: 'reviews', label: `${t.product.reviews}${rating.count ? ` (${rating.count})` : ''}` },
    { id: 'shipping', label: 'Shipping' },
  ];
  const viewerImages = images.map((image) => ({
    url: getProductImageUrl(image.image_url, product.category?.slug),
    alt: image.alt_text || productName,
    title: image.alt_text,
    description,
  }));
  const deliveryDate = (days: number) => new Date(Date.now() + days * 24 * 60 * 60 * 1000)
    .toLocaleDateString(language === 'hi' ? 'hi-IN' : language === 'gu' ? 'gu-IN' : 'en-IN', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    });

  return (
    <main className="product-page">
      <div className="product-breadcrumb wrap-content">
        <Link to="/" className="product-breadcrumb__link">Home</Link>
        <ChevronRight size={14} aria-hidden="true" />
        <Link to="/shop" className="product-breadcrumb__link">{t.nav.shop}</Link>
        <ChevronRight size={14} aria-hidden="true" />
        {product.category && (
          <>
            <Link to={`/shop?category=${product.category.id}`} className="product-breadcrumb__link">{categoryName}</Link>
            <ChevronRight size={14} aria-hidden="true" />
          </>
        )}
        <span className="product-breadcrumb__current">{productName}</span>
      </div>

      <section className="product-layout wrap-content">
        <div className="product-gallery">
          <div className="product-gallery__main">
            {activeImage?.image_url ? (
              <button
                type="button"
                className="product-gallery__zoom"
                onClick={() => setIsViewerOpen(true)}
                aria-label={`${t.product.viewDetails}: ${productName}`}
              >
                <img
                  key={activeImage.id}
                  src={getProductImageUrl(activeImage.image_url, product.category?.slug)}
                  alt={activeImage.alt_text || productName}
                  onError={(event) => {
                    if (event.currentTarget.dataset.fallbackAttempted) {
                      event.currentTarget.remove();
                      return;
                    }
                    event.currentTarget.dataset.fallbackAttempted = 'true';
                    event.currentTarget.src = getCategoryArtwork(product.category?.slug);
                  }}
                />
                <span className="product-gallery__zoom-hint"><ZoomIn size={18} aria-hidden="true" /> View detail</span>
              </button>
            ) : (
              <img className="product-gallery__fallback" src={getCategoryArtwork(product.category?.slug)} alt={`Illustration for ${categoryName || productName}`} />
            )}
            <div className="product-gallery__badges">
              {product.is_new_arrival && <span className="product-badge">New</span>}
              {product.is_featured && <span className="product-badge product-badge--feature">Studio pick</span>}
              {hasDiscount && <span className="product-badge product-badge--sale">{discountPercent}% off</span>}
            </div>
            <button type="button" className="product-gallery__share" onClick={() => void handleShare()} aria-label={t.product.share}>
              <Share2 size={18} aria-hidden="true" />
            </button>
          </div>

          {images.length > 1 && (
            <div className="product-gallery__thumbnails" aria-label="Product images">
              {images.map((image, index) => (
                <button
                  type="button"
                  key={image.id}
                  className={`product-gallery__thumbnail${selectedImage === index ? ' is-selected' : ''}`}
                  onClick={() => setSelectedImage(index)}
                  aria-label={`${productName}, image ${index + 1}`}
                  aria-pressed={selectedImage === index}
                >
                  <img
                    src={getProductImageUrl(image.image_url, product.category?.slug)}
                    alt=""
                    onError={(event) => {
                      if (event.currentTarget.dataset.fallbackAttempted) {
                        event.currentTarget.remove();
                        return;
                      }
                      event.currentTarget.dataset.fallbackAttempted = 'true';
                      event.currentTarget.src = getCategoryArtwork(product.category?.slug);
                    }}
                  />
                </button>
              ))}
            </div>
          )}

          <div className="product-trust-row">
            <div><Truck aria-hidden="true" /><span>Thoughtful delivery</span></div>
            <div><Shield aria-hidden="true" /><span>Carefully packaged</span></div>
            <div><RotateCcw aria-hidden="true" /><span>7-day returns</span></div>
          </div>
        </div>

        <div className="product-information">
          <Link to="/shop" className="product-back-link"><ArrowLeft size={15} aria-hidden="true" /> Back to shop</Link>
          <p className="product-category-label">{categoryName}</p>
          <h1 className="product-title">{productName}</h1>
          <div className="product-rating" aria-label={rating.count ? `${rating.average.toFixed(1)} out of 5 from ${rating.count} reviews` : 'No reviews yet'}>
            <span className="product-rating__stars" aria-hidden="true">
              {Array.from({ length: 5 }, (_, index) => (
                <Star key={index} size={15} className={index < Math.round(rating.average) ? 'is-filled' : ''} />
              ))}
            </span>
            <span>{rating.count ? `${rating.average.toFixed(1)} (${rating.count} reviews)` : 'No reviews yet'}</span>
          </div>
          <div className="product-price-row">
            <span className="product-price">{currencyFormatter.format(currentPrice)}</span>
            {hasDiscount && <span className="product-price product-price--was">{currencyFormatter.format(product.price)}</span>}
            {hasDiscount && <span className="product-discount">Save {discountPercent}%</span>}
          </div>

          <div className={`product-stock${product.stock_quantity === 0 ? ' product-stock--out' : product.stock_quantity <= 3 ? ' product-stock--low' : ''}`}>
            <span className="product-stock__dot" aria-hidden="true" />
            <span>
              {product.stock_quantity === 0
                ? t.product.outOfStock
                : product.stock_quantity <= 3
                  ? `${t.product.onlyLeft.replace('{count}', String(product.stock_quantity))} · Current stock: ${product.stock_quantity}`
                  : `${t.product.inStock} · Current stock: ${product.stock_quantity}`}
            </span>
          </div>

          {description && <p className="product-short-description">{description}</p>}

          {product.sizes?.length > 0 && (
            <fieldset className="product-option">
              <legend>{t.product.size}{selectedSize ? ` · ${selectedSize}` : ''}</legend>
              <div className="product-option__choices">
                {product.sizes.map((size) => (
                  <button
                    type="button"
                    key={size}
                    className={`product-option__choice${selectedSize === size ? ' is-selected' : ''}`}
                    onClick={() => setSelectedSize(size)}
                    aria-pressed={selectedSize === size}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          {product.colors?.length > 0 && (
            <fieldset className="product-option">
              <legend>{t.product.color}{selectedColor ? ` · ${selectedColor}` : ''}</legend>
              <div className="product-option__choices">
                {product.colors.map((color) => (
                  <button
                    type="button"
                    key={color}
                    className={`product-option__choice${selectedColor === color ? ' is-selected' : ''}`}
                    onClick={() => setSelectedColor(color)}
                    aria-pressed={selectedColor === color}
                  >
                    {color}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          <div className="product-option">
            <p className="product-option__label">{t.product.quantity}</p>
            <div className="product-quantity">
              <button
                type="button"
                onClick={() => setQuantity((value) => Math.max(1, value - 1))}
                disabled={quantity <= 1}
                aria-label="Decrease quantity"
              >
                <Minus size={16} aria-hidden="true" />
              </button>
              <span aria-live="polite">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((value) => Math.min(product.stock_quantity, value + 1))}
                disabled={product.stock_quantity === 0 || quantity >= product.stock_quantity}
                aria-label="Increase quantity"
              >
                <Plus size={16} aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="product-actions">
            <button
              type="button"
              className="btn-primary product-actions__add"
              onClick={() => void handleAddToCart()}
              disabled={product.stock_quantity === 0 || isAddingToCart}
            >
              {cartMessage === t.common.success ? <Check size={18} aria-hidden="true" /> : <ShoppingBag size={18} aria-hidden="true" />}
              {isAddingToCart ? t.common.loading : product.stock_quantity === 0 ? t.product.outOfStock : t.product.addToCart}
            </button>
          </div>
          <button
          type="button"
          className={`product-actions__wishlist${isWishlisted ? ' is-selected' : ''}`}
          onClick={() => void handleWishlist()}
          aria-label={isWishlisted ? t.product.removeWishlist : t.product.addWishlist}
          aria-pressed={isWishlisted}
          >
          <Heart size={20} aria-hidden="true" className={isWishlisted ? 'fill-current' : ''} />
          <span>{isWishlisted ? 'Saved to favorites' : 'Favorite'}</span>
          </button>
          <p className="product-feedback" aria-live="polite">{cartMessage}</p>

          <div className="product-delivery">
            <Truck size={20} aria-hidden="true" />
            <div>
              <strong>Estimated delivery</strong>
              <span>{deliveryDate(5)} – {deliveryDate(7)}</span>
            </div>
          </div>

          <a
            href={createWhatsAppLink(`Hi! I'm interested in: ${productName} (${currencyFormatter.format(currentPrice)})`)}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary product-actions__whatsapp"
          >
            <MessageCircle size={18} aria-hidden="true" />
            {t.product.inquireOnWhatsApp}
          </a>

          <div className="product-tabs">
            <div className="product-tabs__list" role="tablist" aria-label="Product information">
              {tabs.map((tab) => (
                <button
                  type="button"
                  key={tab.id}
                  role="tab"
                  id={`product-tab-${tab.id}`}
                  aria-selected={activeTab === tab.id}
                  aria-controls={`product-panel-${tab.id}`}
                  className={`product-tabs__tab${activeTab === tab.id ? ' is-selected' : ''}`}
                  onClick={() => setActiveTab(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <div
              id={`product-panel-${activeTab}`}
              className="product-tabs__panel"
              role="tabpanel"
              aria-labelledby={`product-tab-${activeTab}`}
              tabIndex={0}
            >
              {activeTab === 'description' && <p>{description || 'No description available.'}</p>}
              {activeTab === 'details' && (
                <dl className="product-details">
                  {[
                    [t.product.material, product.material],
                    ['Fabric type', product.fabric_type],
                    ['Dimensions', product.dimensions],
                    ['Pattern', product.pattern],
                    ['SKU', product.sku],
                    ['Customization', product.customization_available ? 'Available' : 'Not available'],
                  ].filter((detail): detail is [string, string] => Boolean(detail[1])).map(([label, value]) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
              )}
              {activeTab === 'reviews' && <p>Reviews are coming soon.</p>}
              {activeTab === 'shipping' && (
                <ul className="product-shipping-list">
                  <li><Truck size={17} aria-hidden="true" /> Free shipping on orders above ₹1,999.</li>
                  <li><Shield size={17} aria-hidden="true" /> Each order is packed with care.</li>
                  <li><RotateCcw size={17} aria-hidden="true" /> Returns accepted within 7 days.</li>
                </ul>
              )}
            </div>
          </div>
        </div>
      </section>

      {(relatedProducts.length > 0 || relatedError) && (
        <section className="product-related wrap-content" aria-labelledby="related-products-heading">
          <div className="product-related__heading">
            <div>
              <span className="product-category-label">More from the studio</span>
              <h2 id="related-products-heading">{t.product.relatedProducts}</h2>
            </div>
            <div className="product-related__controls">
              <button
                type="button"
                aria-label="Previous products"
                onClick={() => relatedGridRef.current?.scrollBy({ left: -320, behavior: 'smooth' })}
              >
                <ChevronLeft size={18} aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Next products"
                onClick={() => relatedGridRef.current?.scrollBy({ left: 320, behavior: 'smooth' })}
              >
                <ChevronRight size={18} aria-hidden="true" />
              </button>
            </div>
          </div>
          {relatedError ? (
            <p className="text-coffee" role="status">{t.common.error}</p>
          ) : (
            <div className="product-related__grid" ref={relatedGridRef}>
              {relatedProducts.map((relatedProduct) => {
                const relatedName = localized(relatedProduct.name, relatedProduct.name_hi, relatedProduct.name_gu);
                const relatedImage = relatedProduct.images?.[0]?.image_url;
                return (
                  <Link key={relatedProduct.id} to={`/product/${relatedProduct.slug}`} className="product-related-card">
                    <div className="product-related-card__image">
                      <div className="product-image-placeholder" aria-hidden="true" />
                      <img
                        src={getProductImageUrl(relatedImage, relatedProduct.category?.slug)}
                        alt={relatedImage ? relatedProduct.images?.[0]?.alt_text || relatedName : ''}
                        loading="lazy"
                        onError={(event) => {
                          if (event.currentTarget.dataset.fallbackAttempted) {
                            event.currentTarget.remove();
                            return;
                          }
                          event.currentTarget.dataset.fallbackAttempted = 'true';
                          event.currentTarget.src = getCategoryArtwork(relatedProduct.category?.slug);
                        }}
                      />
                    </div>
                    <h3>{relatedName}</h3>
                    <p>{currencyFormatter.format(relatedProduct.sale_price ?? relatedProduct.price)}</p>
                  </Link>
                );
              })}
            </div>
          )}
          {!relatedError && (
            <Link to="/shop" className="product-related__more">More products <ArrowRight size={15} aria-hidden="true" /></Link>
          )}
        </section>
      )}

      {viewerImages.length > 0 && (
        <FabricImageViewer
          images={viewerImages}
          initialIndex={selectedImage}
          isOpen={isViewerOpen}
          onClose={() => setIsViewerOpen(false)}
        />
      )}
    </main>
  );
}
