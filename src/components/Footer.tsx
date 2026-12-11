import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Facebook, Instagram, MapPin, MessageCircle, Pin, Youtube } from 'lucide-react';
import { useSiteSettings } from '../context/SiteSettingsContext';

export default function Footer() {
  const { settings } = useSiteSettings();

  // Listen for settings updates
  useEffect(() => {
    const handleSettingsUpdate = () => {
      console.log('🎨 Footer: Settings updated, re-rendering...');
    };

    window.addEventListener('settingsUpdated', handleSettingsUpdate);
    return () => window.removeEventListener('settingsUpdated', handleSettingsUpdate);
  }, []);

  return (
    <footer className="bg-chocolate text-ivory/80">
      <div className="gold-divider-thick" />
      
      {/* Main Footer */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12">
          {/* Brand */}
          <div className="lg:col-span-1">
            <div className="flex items-center gap-3 mb-6">
              {settings.logo_url ? (
                <img 
                  src={settings.logo_url} 
                  alt={settings.site_name}
                  className="h-12 w-auto object-contain"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                    const parent = e.currentTarget.parentElement;
                    if (parent) {
                      const fallback = document.createElement('div');
                      fallback.className = 'w-12 h-12 rounded-full bg-gold/20 flex items-center justify-center border border-gold/30';
                      fallback.innerHTML = '<span class="text-xl" role="img" aria-label="Mimiko">🎨</span>';
                      parent.insertBefore(fallback, parent.firstChild);
                    }
                  }}
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-gold/20 flex items-center justify-center border border-gold/30">
                  <span className="text-xl" role="img" aria-label="Mimiko">🎨</span>
                </div>
              )}
              <div>
                <h3 className="font-heading text-xl font-semibold text-ivory">{settings.site_name}</h3>
                <p className="text-[10px] tracking-[0.2em] uppercase text-gold">Fabric Art</p>
              </div>
            </div>
            <p className="text-sm leading-relaxed text-ivory/50 mb-6">
              {settings.footer_about_text || 'Handcrafted fabric art, thoughtfully painted and uniquely designed for you. Each piece tells a story of creativity and passion.'}
            </p>
            <p className="text-gold font-heading text-sm italic">{settings.site_tagline || 'Paint ♥ Create ♥ Be You'}</p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="font-heading text-lg font-semibold text-ivory mb-6">Explore</h4>
            <ul className="space-y-3">
              {[
                { label: 'Shop', path: '/shop' },
                { label: 'Collections', path: '/collections' },
                { label: 'Custom Creations', path: '/custom-creations' },
                { label: 'Book an appointment', path: '/book-appointment' },
                { label: 'Our Story', path: '/our-story' },
                { label: 'Gallery', path: '/gallery' },
              ].map(link => (
                <li key={link.path}>
                  <Link
                    to={link.path}
                    className="text-sm text-ivory/50 hover:text-gold transition-colors duration-300"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Customer Service */}
          <div>
            <h4 className="font-heading text-lg font-semibold text-ivory mb-6">Customer care</h4>
            <ul className="space-y-3">
              {[
                { label: 'Contact us', path: '/contact' },
                { label: 'Custom orders', path: '/custom-creations' },
                { label: 'Shipping information', path: '/contact' },
                { label: 'Returns', path: '/contact' },
                { label: 'Customer gallery', path: '/gallery' },
              ].map((link, i) => (
                <li key={i}>
                  <Link
                    to={link.path}
                    className="text-sm text-ivory/50 hover:text-gold transition-colors duration-300"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="font-heading text-lg font-semibold text-ivory mb-6">Get in touch</h4>
            <ul className="space-y-4">
              {settings.whatsapp && (
                <li className="flex items-center gap-3">
                  <MessageCircle size={16} className="text-gold" aria-hidden="true" />
                  <a 
                    href={`https://wa.me/${settings.whatsapp.replace(/[^0-9]/g, '')}`} 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    className="text-sm text-ivory/50 hover:text-gold transition-colors"
                  >
                    {settings.whatsapp}
                  </a>
                </li>
              )}
              {settings.instagram_url && (
                <li className="flex items-center gap-3">
                  <Instagram size={16} className="text-gold" aria-hidden="true" />
                  <a 
                    href={settings.instagram_url} 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    className="text-sm text-ivory/50 hover:text-gold transition-colors"
                  >
                    {settings.instagram_handle || 'Instagram'}
                  </a>
                </li>
              )}
              {settings.pinterest_url && (
                <li className="flex items-center gap-3">
                  <Pin size={16} className="text-gold" aria-hidden="true" />
                  <a 
                    href={settings.pinterest_url} 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    className="text-sm text-ivory/50 hover:text-gold transition-colors"
                  >
                    Pinterest
                  </a>
                </li>
              )}
              {!settings.whatsapp && !settings.instagram_url && !settings.pinterest_url && (
                <li className="text-sm text-ivory/50">
                  <span className="inline-flex items-center gap-2"><MapPin size={15} aria-hidden="true" /> Contact information not available</span>
                </li>
              )}
            </ul>

            <div className="mt-8">
                <p className="text-xs font-label tracking-wider uppercase text-ivory/50 mb-3">From our studio</p>
                {settings.instagram_url && (
                  <a href={settings.instagram_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-sm text-ivory/70 hover:text-gold transition-colors">
                    <Instagram size={16} aria-hidden="true" />
                    {settings.instagram_handle || 'Follow us on Instagram'}
                  </a>
                )}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-ivory/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-ivory/30">
            {settings.copyright_text || `© ${new Date().getFullYear()} ${settings.site_name} | Fabric Art. All rights reserved.`}
          </p>
          <div className="flex items-center gap-6">
            {settings.instagram_url && (
              <a href={settings.instagram_url} target="_blank" rel="noopener noreferrer" className="text-ivory/30 hover:text-gold transition-colors text-lg">
                <Instagram size={18} aria-hidden="true" />
              </a>
            )}
            {settings.whatsapp && (
              <a 
                href={`https://wa.me/${settings.whatsapp.replace(/[^0-9]/g, '')}`} 
                target="_blank" 
                rel="noopener noreferrer" 
                className="text-ivory/30 hover:text-gold transition-colors text-lg"
              >
                <MessageCircle size={18} aria-hidden="true" />
              </a>
            )}
            {settings.facebook_url && (
              <a href={settings.facebook_url} target="_blank" rel="noopener noreferrer" className="text-ivory/30 hover:text-gold transition-colors text-lg">
                <Facebook size={18} aria-hidden="true" />
              </a>
            )}
            {settings.youtube_url && (
              <a href={settings.youtube_url} target="_blank" rel="noopener noreferrer" className="text-ivory/30 hover:text-gold transition-colors text-lg">
                <Youtube size={18} aria-hidden="true" />
              </a>
            )}
            {settings.pinterest_url && (
              <a href={settings.pinterest_url} target="_blank" rel="noopener noreferrer" className="text-ivory/30 hover:text-gold transition-colors text-lg">
                <Pin size={18} aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
