import { Database, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function DatabaseSetup() {
  return (
    <main className="min-h-screen bg-ivory px-4 py-16">
      <section className="mx-auto max-w-3xl rounded-lg border border-beige/30 bg-pearl p-8 shadow-luxury">
        <div className="mb-6 flex items-center gap-3">
          <Database size={32} className="text-gold" aria-hidden="true" />
          <div>
            <p className="text-sm font-medium uppercase tracking-wide text-coffee">Mimiko Studio</p>
            <h1 className="font-heading text-3xl text-chocolate">Database setup is review-gated</h1>
          </div>
        </div>

        <div className="mb-8 rounded-md border border-sage/30 bg-sage/10 p-4 text-coffee">
          <p className="flex items-start gap-2">
            <ShieldCheck size={20} className="mt-0.5 shrink-0 text-sage" aria-hidden="true" />
            <span>
              Browser-based setup and automatic SQL execution are disabled. They can bypass
              database security and make destructive changes without a reviewed migration.
            </span>
          </p>
        </div>

        <h2 className="mb-3 font-heading text-xl text-chocolate">Safe setup sequence</h2>
        <ol className="mb-8 list-decimal space-y-3 pl-6 text-coffee">
          <li>Build and test the schema on the separate staging Supabase project.</li>
          <li>Review the complete migration before running it in Supabase SQL Editor.</li>
          <li>Test storefront and admin permissions as guest, customer, and admin.</li>
          <li>Back up production and approve a separate production migration before cutover.</li>
        </ol>

        <p className="mb-8 text-sm text-coffee/80">
          Never put a Supabase secret key in this website, a <code>VITE_</code> variable, or a
          committed file. Only public publishable configuration belongs in the browser.
        </p>

        <div className="flex flex-wrap gap-3">
          <Link to="/admin/login" className="btn-primary">Admin sign in</Link>
          <Link to="/" className="btn-outline">Back to storefront</Link>
        </div>
      </section>
    </main>
  );
}
