import { Link } from 'react-router-dom';
import { Heart, Palette, Sparkles, Award } from 'lucide-react';

export default function OurStory() {
  return (
    <main className="editorial-page story-page">
      <section className="editorial-hero">
        <div className="editorial-hero__art" aria-hidden="true" />
        <div className="editorial-hero__content">
          <span className="editorial-eyebrow">Our journey</span>
          <h1>Art, with a human touch.</h1>
          <p className="italic">
            "Every brushstroke carries a piece of our heart."
          </p>
        </div>
      </section>

      {/* Story Content */}
      <section className="story-content">
        <div className="story-content__inner">
          <div className="prose prose-lg max-w-none">
            <div className="story-intro">
              <span className="editorial-eyebrow">The studio behind the art</span>
              <h2>
                From a Passion for Art to a Studio of Dreams
              </h2>
              <div className="gold-divider w-16 mx-auto" />
            </div>

            <div className="story-copy">
              <p>
                Mimiko Studio was born from a simple yet profound belief — that art should be wearable, touchable, and part of everyday life. What started as a personal passion for fabric painting has blossomed into a creative studio where handmade artistry meets modern design.
              </p>
              <p>
                The name "Mimiko" reflects our philosophy of blending creativity with care. Every piece that leaves our studio carries the warmth of human touch, the precision of skilled craftsmanship, and the uniqueness that only handmade art can offer.
              </p>
              <p>
                Our journey began with a brush, some fabric colors, and a dream to create something beautiful. Today, we paint on clothing, bags, home decor, accessories, and create personalized gifts that become cherished keepsakes. Each creation is a collaboration between our artistic vision and your personal style.
              </p>
            </div>
          </div>

          {/* Values */}
          <div className="story-values">
            {[
              { icon: <Heart size={24} />, title: 'Made with Love', desc: 'Every piece is created with genuine passion and attention to detail.' },
              { icon: <Palette size={24} />, title: 'Artistic Expression', desc: 'We believe in the power of art to transform the ordinary into the extraordinary.' },
              { icon: <Sparkles size={24} />, title: 'Uniqueness', desc: 'No two pieces are exactly alike. Your creation will be truly one-of-a-kind.' },
              { icon: <Award size={24} />, title: 'Quality Promise', desc: 'We use premium materials and techniques to ensure lasting beauty.' },
            ].map((value, i) => (
              <div key={i} className="story-value-card">
                <div className="story-value-card__icon">
                  {value.icon}
                </div>
                <h3 className="font-heading text-xl font-medium text-chocolate mb-2">{value.title}</h3>
                <p className="text-sm text-coffee/60">{value.desc}</p>
              </div>
            ))}
          </div>

          {/* Process */}
          <div className="story-process">
            <div className="story-intro">
              <span className="editorial-eyebrow">From idea to keepsake</span>
              <h2>Our creative process</h2>
              <div className="gold-divider w-16 mx-auto mt-4" />
            </div>
            <div className="story-process__grid">
              {[
                { step: '01', title: 'Consultation', desc: 'We discuss your vision, preferences, and ideas.' },
                { step: '02', title: 'Design', desc: 'Our artists create a concept tailored to your style.' },
                { step: '03', title: 'Creation', desc: 'Meticulous hand-painting with premium fabric colors.' },
                { step: '04', title: 'Delivery', desc: 'Your unique creation, carefully packaged and delivered.' },
              ].map((step, i) => (
                <div key={i} className="story-step">
                  <span>{step.step}</span>
                  <h3>{step.title}</h3>
                  <p>{step.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* CTA */}
          <div className="story-cta">
            <h2>
              Ready to Create Something Beautiful?
            </h2>
            <p>Let's bring your vision to life together.</p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/custom-creations" className="btn-primary">🎨 Start Your Creation</Link>
              <Link to="/book-appointment" className="btn-secondary !border-ivory/30 !text-ivory">📅 Book Consultation</Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
