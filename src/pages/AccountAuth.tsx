import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Lock, Mail, UserRound } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { getProfileRole, getSafeAdminRedirect } from '../lib/auth';

type AuthMode = 'signin' | 'signup';

export default function AccountAuth() {
  const [mode, setMode] = useState<AuthMode>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    let active = true;
    const redirectExistingAdmin = async () => {
      if (!isSupabaseConfigured) return;
      try {
        const { data, error: sessionError } = await supabase.auth.getUser();
        if (sessionError) throw sessionError;
        if (!data.user) return;
        const role = await getProfileRole(data.user.id);
        const adminRedirect = getSafeAdminRedirect(new URLSearchParams(location.search).get('redirectTo'));
        if (active && role === 'admin') navigate(adminRedirect || '/admin', { replace: true });
      } catch (authError) {
        console.error('Unable to restore account session:', authError);
      }
    };
    void redirectExistingAdmin();
    return () => {
      active = false;
    };
  }, [location.search, navigate]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setNotice('');

    if (!isSupabaseConfigured) {
      setError('Account access is unavailable until Supabase is configured.');
      return;
    }

    if (mode === 'signup' && password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'signup') {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { full_name: fullName.trim() } },
        });
        if (signUpError) throw signUpError;

        if (data.session) {
          navigate('/shop', { replace: true });
        } else {
          setNotice('Account created. Check your email to confirm your address, then sign in.');
        }
        return;
      }

      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (signInError) throw signInError;
      if (!data.user) throw new Error('Sign-in completed without a user session.');
      const role = await getProfileRole(data.user.id);
      const adminRedirect = getSafeAdminRedirect(new URLSearchParams(location.search).get('redirectTo'));
      navigate(role === 'admin' ? adminRedirect || '/admin' : '/shop', { replace: true });
    } catch (authError) {
      setError(authError instanceof Error ? authError.message : 'Unable to complete account request.');
    } finally {
      setLoading(false);
    }
  };

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setError('');
    setNotice('');
  };

  return (
    <main className="min-h-screen bg-ivory flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-champagne/10 flex items-center justify-center">
            <span className="text-2xl" aria-hidden="true">🎨</span>
          </div>
          <p className="text-xs uppercase tracking-[0.2em] text-champagne mb-2">Mimiko Studio</p>
          <h1 className="font-heading text-3xl font-semibold text-espresso">
            {mode === 'signin' ? 'Welcome back' : 'Create your account'}
          </h1>
          <p className="text-sm text-espresso/55 mt-2">
            {mode === 'signin' ? 'Sign in to your studio account.' : 'Join us and keep your studio details in one place.'}
          </p>
        </div>

        <div className="bg-pearl border border-beige/30 rounded-sm p-7 sm:p-8">
          <div className="grid grid-cols-2 border-b border-beige/40 mb-6" role="tablist" aria-label="Account access">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signin'}
              onClick={() => switchMode('signin')}
              className={`py-3 text-sm transition-colors ${mode === 'signin' ? 'text-espresso border-b-2 border-champagne font-semibold' : 'text-espresso/50'}`}
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              onClick={() => switchMode('signup')}
              className={`py-3 text-sm transition-colors ${mode === 'signup' ? 'text-espresso border-b-2 border-champagne font-semibold' : 'text-espresso/50'}`}
            >
              Create account
            </button>
          </div>

          {error && (
            <div className="mb-5 p-3 bg-red-50 border border-red-200 rounded-sm text-sm text-red-700" role="alert">
              {error}
            </div>
          )}
          {notice && (
            <div className="mb-5 p-3 bg-green-50 border border-green-200 rounded-sm text-sm text-green-800" role="status">
              {notice}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {mode === 'signup' && (
              <div>
                <label htmlFor="account-full-name" className="block text-xs font-label tracking-wider uppercase text-espresso/70 mb-2">
                  <UserRound size={12} className="inline mr-1" aria-hidden="true" /> Full name
                </label>
                <input
                  id="account-full-name"
                  type="text"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  autoComplete="name"
                  required
                  maxLength={120}
                  className="input-luxury"
                  placeholder="Your name"
                />
              </div>
            )}

            <div>
              <label htmlFor="account-email" className="block text-xs font-label tracking-wider uppercase text-espresso/70 mb-2">
                <Mail size={12} className="inline mr-1" aria-hidden="true" /> Email
              </label>
              <input
                id="account-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                required
                className="input-luxury"
                placeholder="you@example.com"
              />
            </div>

            <div>
              <label htmlFor="account-password" className="block text-xs font-label tracking-wider uppercase text-espresso/70 mb-2">
                <Lock size={12} className="inline mr-1" aria-hidden="true" /> Password
              </label>
              <input
                id="account-password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                required
                minLength={8}
                className="input-luxury"
                placeholder={mode === 'signup' ? 'At least 8 characters' : 'Enter password'}
              />
            </div>

            {mode === 'signup' && (
              <div>
                <label htmlFor="account-confirm-password" className="block text-xs font-label tracking-wider uppercase text-espresso/70 mb-2">
                  <Lock size={12} className="inline mr-1" aria-hidden="true" /> Confirm password
                </label>
                <input
                  id="account-confirm-password"
                  type="password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  autoComplete="new-password"
                  required
                  minLength={8}
                  className="input-luxury"
                  placeholder="Repeat your password"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !isSupabaseConfigured}
              className="btn-luxury-filled w-full disabled:opacity-50"
            >
              {loading ? 'Please wait...' : mode === 'signin' ? 'Sign in' : 'Create account'}
            </button>
          </form>

          <p className="text-xs text-espresso/50 mt-5 text-center">
            New accounts are customer accounts. Admin access is granted separately.
          </p>
        </div>

        <div className="flex items-center justify-between text-xs text-espresso/45 mt-6">
          <Link to="/" className="hover:text-champagne">Continue shopping</Link>
          <Link to="/admin/login" className="hover:text-champagne">Admin sign in</Link>
        </div>
      </div>
    </main>
  );
}
