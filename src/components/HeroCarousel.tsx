import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';
import { getActiveHeroBanners, HeroBanner } from '../lib/contentService';
import { useSiteSettings } from '../context/SiteSettingsContext';

interface HeroCarouselProps {
  featureImage?: { src: string; alt: string };
}

export default function HeroCarousel({ featureImage }: HeroCarouselProps) {
  const { settings } = useSiteSettings();
  const [banners, setBanners] = useState<HeroBanner[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    loadBanners();
  }, []);

  const loadBanners = async () => {
    setLoading(true);
    const data = await getActiveHeroBanners();
    setBanners(data);
    setLoading(false);
  };

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduceMotion(preference.matches);
    const updatePreference = (event: MediaQueryListEvent) => setReduceMotion(event.matches);
    preference.addEventListener('change', updatePreference);
    return () => preference.removeEventListener('change', updatePreference);
  }, []);

  useEffect(() => {
    if (banners.length <= 1 || reduceMotion) return;

    const currentBanner = banners[currentIndex];
    if (!currentBanner) return;

    const timer = setTimeout(() => {
      goToNext();
    }, currentBanner.duration);

    return () => clearTimeout(timer);
  }, [currentIndex, banners, reduceMotion]);

  const goToNext = () => {
    if (banners.length <= 1) return;
    setIsTransitioning(true);
    setTimeout(() => {
      setCurrentIndex((prev) => (prev + 1) % banners.length);
      setIsTransitioning(false);
    }, 500);
  };

  const goToPrevious = () => {
    if (banners.length <= 1) return;
    setIsTransitioning(true);
    setTimeout(() => {
      setCurrentIndex((prev) => (prev - 1 + banners.length) % banners.length);
      setIsTransitioning(false);
    }, 500);
  };

  const goToSlide = (index: number) => {
    if (index === currentIndex) return;
    setIsTransitioning(true);
    setTimeout(() => {
      setCurrentIndex(index);
      setIsTransitioning(false);
    }, 500);
  };

  if (loading) {
    return (
      <div className="home-hero home-hero--loading" role="status" aria-label="Loading featured artwork">
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="spinner-luxury" />
        </div>
      </div>
    );
  }

  // Fallback hero section when no banners are available
  if (banners.length === 0) {
    return (
      <section className="hero-fallback home-hero home-hero--fallback relative flex items-center overflow-hidden">
        <div className="hero-fallback__surface absolute inset-0" aria-hidden="true" />
        <div className="home-hero__inner relative z-10 mx-auto grid w-full max-w-7xl items-center gap-10 px-4 py-20 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:px-8 lg:py-24">
          <div className="home-hero__copy">
            <div className="mb-6 flex items-center gap-3">
              <span className="hero-fallback__rule" aria-hidden="true" />
              <span className="text-xs font-label uppercase tracking-[var(--raw-letter-spacing-wide)] text-gold">Hand-painted, made by hand</span>
            </div>
            <h1 className="max-w-3xl font-heading text-5xl font-medium leading-[0.98] text-chocolate sm:text-6xl lg:text-7xl">
              {settings.hero_title || 'Where art meets everyday life.'}
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-coffee">
              {settings.hero_subtitle || 'Hand-painted creations, made with love.'}{' '}
              {settings.hero_description}
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to={settings.hero_primary_button_link || '/collections'} className="btn-primary group">
                {settings.hero_primary_button_text || 'Explore the collection'}
                <ArrowRight size={16} className="ml-2 transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </Link>
              <Link to={settings.hero_secondary_button_link || '/custom-creations'} className="btn-secondary">
                {settings.hero_secondary_button_text || 'Create something personal'}
              </Link>
            </div>
            <p className="mt-6 text-sm text-coffee">{settings.site_tagline}</p>
          </div>
          <div className="hero-fallback__art home-hero__art" aria-hidden="true">
            {featureImage && <img className="hero-fallback__feature-image" src={featureImage.src} alt={featureImage.alt} />}
            <div className="hero-fallback__fabric" />
            <div className="hero-fallback__motif hero-fallback__motif--one" />
            <div className="hero-fallback__motif hero-fallback__motif--two" />
            <div className="hero-fallback__caption">
              <span>Original artwork</span>
              <span>Made with intention</span>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const currentBanner = banners[currentIndex];
  if (!currentBanner) return null;

  const getTransitionClass = () => {
    switch (currentBanner.transition_type) {
      case 'slide':
        return 'transform hero-banner-content';
      case 'fade-slide':
        return 'opacity-0 transform translate-x-4 hero-banner-content';
      case 'fade':
      default:
        return 'opacity-0 hero-banner-content';
    }
  };

  const getActiveClass = () => {
    switch (currentBanner.transition_type) {
      case 'slide':
        return 'transform translate-x-0';
      case 'fade-slide':
        return 'opacity-100 transform translate-x-0';
      case 'fade':
      default:
        return 'opacity-100';
    }
  };

  return (
    <section className="home-hero home-hero--banner relative min-h-screen flex items-center overflow-hidden">
      {/* Background Image */}
      <div className="absolute inset-0">
        <picture>
          {currentBanner.mobile_image_url && (
            <source
              media="(max-width: 768px)"
              srcSet={currentBanner.mobile_image_url}
            />
          )}
          {currentBanner.tablet_image_url && (
            <source
              media="(max-width: 1024px)"
              srcSet={currentBanner.tablet_image_url}
            />
          )}
          <img
            src={currentBanner.desktop_image_url}
            alt={currentBanner.title}
            className={`hero-banner__image w-full h-full object-cover ${
              isTransitioning ? 'scale-105 opacity-0' : 'scale-100 opacity-100'
            }`}
          />
        </picture>
        <div className="hero-banner-overlay absolute inset-0" />
      </div>

      {/* Content */}
      <div className="home-hero__banner-inner relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-32 w-full">
        <div className={`home-hero__banner-copy max-w-3xl ${getTransitionClass()} ${!isTransitioning ? getActiveClass() : ''}`}>
          {/* Small Label */}
          {currentBanner.subtitle && (
            <div className="flex items-center gap-3 mb-6">
              <div className="hero-fallback__rule" />
              <span className="text-gold text-xs font-label tracking-[var(--raw-letter-spacing-wide)] uppercase">
                {currentBanner.subtitle}
              </span>
            </div>
          )}

          {/* Main Title */}
          <h1 className="font-heading text-5xl sm:text-6xl lg:text-7xl font-light text-ivory leading-tight mb-4">
            {currentBanner.title}
          </h1>

          {/* Highlighted Title */}
          {currentBanner.description && (
            <h2 className="font-heading text-5xl sm:text-6xl lg:text-7xl font-light italic text-gold leading-tight mb-6">
              {currentBanner.description}
            </h2>
          )}

          {/* Button */}
          {currentBanner.button_text && currentBanner.button_url && (
            <div className="mt-8">
              {currentBanner.button_url.startsWith('http') ? (
                <a
                  href={currentBanner.button_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary group inline-flex items-center gap-2"
                >
                  {currentBanner.button_text}
                </a>
              ) : (
                <Link
                  to={currentBanner.button_url}
                  className="btn-primary group inline-flex items-center gap-2"
                >
                  {currentBanner.button_text}
                </Link>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Navigation Arrows */}
      {banners.length > 1 && (
        <>
          <button
            onClick={goToPrevious}
            className="hero-carousel__arrow absolute left-4 top-1/2 -translate-y-1/2 z-20"
            aria-label="Previous banner"
          >
            <ChevronLeft size={24} />
          </button>
          <button
            onClick={goToNext}
            className="hero-carousel__arrow absolute right-4 top-1/2 -translate-y-1/2 z-20"
            aria-label="Next banner"
          >
            <ChevronRight size={24} />
          </button>
        </>
      )}

      {/* Dot Indicators */}
      {banners.length > 1 && (
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-20 flex gap-2">
          {banners.map((_, index) => (
            <button
              key={index}
              onClick={() => goToSlide(index)}
              className="hero-carousel__dot"
              aria-current={index === currentIndex}
              aria-label={`Go to slide ${index + 1}`}
            />
          ))}
        </div>
      )}
    </section>
  );
}
