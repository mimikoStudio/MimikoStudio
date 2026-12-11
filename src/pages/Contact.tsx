import { useState } from 'react';
import { Clock, Mail, MapPin, MessageCircle, Phone, Send } from 'lucide-react';
import { createWhatsAppLink } from '../lib/supabase';
import { useSiteSettings } from '../context/SiteSettingsContext';

export default function Contact() {
  const { settings } = useSiteSettings();
  const [submitted, setSubmitted] = useState(false);
  const [whatsAppUrl, setWhatsAppUrl] = useState('');
  const [formData, setFormData] = useState({ name: '', email: '', subject: '', message: '' });

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const message = [
      `Hello Mimiko Studio, my name is ${formData.name}.`,
      `Email: ${formData.email}`,
      `Subject: ${formData.subject}`,
      '',
      formData.message,
    ].join('\n');
    setWhatsAppUrl(createWhatsAppLink(message));
    setSubmitted(true);
  };

  const phoneLink = settings.phone.replace(/[^\d+]/g, '');

  return (
    <main className="editorial-page contact-page">
      <section className="editorial-hero">
        <div className="editorial-hero__art" aria-hidden="true" />
        <div className="editorial-hero__content">
          <span className="editorial-eyebrow">We’re here to help</span>
          <h1>Let’s talk about art.</h1>
          <p>Questions about a piece or an idea for something custom? We’d love to hear from you.</p>
        </div>
      </section>

      <section className="contact-section wrap-content" aria-labelledby="contact-heading">
        <aside className="contact-information">
          <span className="editorial-eyebrow">Get in touch</span>
          <h2 id="contact-heading">A real person, just a message away.</h2>
          <p>Reach out through your preferred channel and our studio will get back to you.</p>

          <div className="contact-information__list">
            {settings.phone && (
              <a href={`tel:${phoneLink}`} className="contact-information__item">
                <span><Phone size={18} aria-hidden="true" /></span>
                <div><small>Phone & WhatsApp</small><strong>{settings.phone}</strong></div>
              </a>
            )}
            {settings.email && (
              <a href={`mailto:${settings.email}`} className="contact-information__item">
                <span><Mail size={18} aria-hidden="true" /></span>
                <div><small>Email</small><strong>{settings.email}</strong></div>
              </a>
            )}
            {settings.address && (
              <a
                href={settings.google_maps_url || undefined}
                target={settings.google_maps_url ? '_blank' : undefined}
                rel={settings.google_maps_url ? 'noopener noreferrer' : undefined}
                className="contact-information__item"
              >
                <span><MapPin size={18} aria-hidden="true" /></span>
                <div><small>Studio</small><strong>{settings.address}</strong></div>
              </a>
            )}
            {settings.business_hours && (
              <div className="contact-information__item">
                <span><Clock size={18} aria-hidden="true" /></span>
                <div><small>Studio hours</small><strong>{settings.business_hours}</strong></div>
              </div>
            )}
          </div>

          {settings.instagram_url && (
            <a href={settings.instagram_url} target="_blank" rel="noopener noreferrer" className="contact-social-link">
              Follow {settings.instagram_handle || 'our studio'} on Instagram
            </a>
          )}
        </aside>

        <div className="contact-form-panel">
          {submitted ? (
            <div className="contact-success" role="status">
              <span className="cart-state-card__icon"><Send size={24} aria-hidden="true" /></span>
              <h2>Your message is ready.</h2>
              <p>Continue to WhatsApp to send it to the studio. Your message has not been sent until you confirm it there.</p>
              <div className="contact-success__actions">
                <a href={whatsAppUrl} target="_blank" rel="noopener noreferrer" className="btn-primary">
                  <MessageCircle size={16} aria-hidden="true" /> Open WhatsApp
                </a>
                <button type="button" className="btn-secondary" onClick={() => setSubmitted(false)}>
                  Edit message
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="contact-form">
              <h2>Send us a message</h2>
              <div className="contact-form__grid">
                <label className="checkout-field">
                  <span>Name *</span>
                  <input autoComplete="name" required value={formData.name} onChange={(event) => setFormData((current) => ({ ...current, name: event.target.value }))} />
                </label>
                <label className="checkout-field">
                  <span>Email *</span>
                  <input type="email" autoComplete="email" required value={formData.email} onChange={(event) => setFormData((current) => ({ ...current, email: event.target.value }))} />
                </label>
                <label className="checkout-field contact-form__wide">
                  <span>Subject *</span>
                  <input required value={formData.subject} onChange={(event) => setFormData((current) => ({ ...current, subject: event.target.value }))} />
                </label>
                <label className="checkout-field contact-form__wide">
                  <span>Message *</span>
                  <textarea rows={6} required value={formData.message} onChange={(event) => setFormData((current) => ({ ...current, message: event.target.value }))} />
                </label>
              </div>
              <button type="submit" className="btn-primary contact-form__submit">
                <Send size={15} aria-hidden="true" /> Prepare WhatsApp message
              </button>
            </form>
          )}
        </div>
      </section>
    </main>
  );
}
