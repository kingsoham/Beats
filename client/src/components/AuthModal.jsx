import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { useLibraryStore } from '../store/useLibraryStore';
import { apiRequest } from '../api/client';

export default function AuthModal() {
  const {
    authModalOpen,
    authMode,
    setAuthMode,
    closeAuthModal,
    login,
    signup,
    loginWithGoogle,
  } = useAuthStore();
  const fetchLibrary = useLibraryStore((s) => s.fetchLibrary);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [consentChecked, setConsentChecked] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [googleConfig, setGoogleConfig] = useState({ loaded: false, enabled: false, clientId: '' });

  const googleBtnRef = useRef(null);

  useEffect(() => {
    if (!authModalOpen) return undefined;
    let active = true;
    apiRequest('/api/auth/config')
      .then((res) => {
        if (!active) return;
        setGoogleConfig({
          loaded: true,
          enabled: Boolean(res?.googleEnabled && res?.googleClientId),
          clientId: res?.googleClientId || '',
        });
      })
      .catch(() => {
        if (!active) return;
        setGoogleConfig({ loaded: true, enabled: false, clientId: '' });
      });
    return () => {
      active = false;
    };
  }, [authModalOpen]);

  useEffect(() => {
    if (!authModalOpen || !googleConfig.enabled || !googleConfig.clientId) return undefined;

    let cancelled = false;
    let attempts = 0;

    const initGoogleButton = () => {
      if (cancelled || !googleBtnRef.current) return;
      if (!window.google?.accounts?.id) {
        if (attempts < 20) {
          attempts += 1;
          setTimeout(initGoogleButton, 200);
        }
        return;
      }

      window.google.accounts.id.initialize({
        client_id: googleConfig.clientId,
        callback: async (response) => {
          if (!response?.credential) {
            setError('Google sign-in did not return a credential.');
            return;
          }
          setError('');
          setSubmitting(true);
          try {
            await loginWithGoogle(response.credential);
            await fetchLibrary();
          } catch (err) {
            setError(err?.message || 'Google sign-in failed');
          } finally {
            setSubmitting(false);
          }
        },
      });

      googleBtnRef.current.replaceChildren();
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: 'outline',
        size: 'large',
        width: 340,
        text: 'continue_with',
        shape: 'rectangular',
      });
    };

    initGoogleButton();
    return () => {
      cancelled = true;
    };
  }, [authModalOpen, googleConfig, loginWithGoogle, fetchLibrary]);

  if (!authModalOpen) return null;

  const isSignup = authMode === 'signup';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSignup && !consentChecked) {
      setError('Please tick the consent box to create an account.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      if (isSignup) {
        await signup({ name, email, password });
      } else {
        await login({ email, password });
      }
      await fetchLibrary();
      setName('');
      setPassword('');
      setConsentChecked(false);
    } catch (err) {
      setError(err.message || 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/45 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-xl border border-stone-900/15 shadow-2xl overflow-hidden">
        <div className="bg-[#FBEAE4] px-6 py-5 flex items-center justify-between border-b border-stone-900/10">
          <div className="flex items-center gap-2.5">
            <img
              src="/logo.png"
              alt="BentoBeats logo"
              className="w-9 h-9 rounded-lg object-contain bg-white border border-stone-900/10 p-0.5"
            />
            <div>
              <h2 className="font-display font-bold text-lg text-stone-900">
                {isSignup ? 'Create your account' : 'Welcome back'}
              </h2>
              <p className="text-xs text-stone-600">
                Save favorites, playlists, and listening history
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeAuthModal}
            aria-label="Close sign in dialog"
            className="p-1.5 rounded-lg hover:bg-white/70 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {error && (
            <div className="px-3.5 py-2.5 rounded-lg bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
              {error}
            </div>
          )}

          {googleConfig.enabled ? (
            <div className="flex justify-center min-h-[44px]" ref={googleBtnRef} />
          ) : (
            googleConfig.loaded && (
              <p className="text-[11px] text-stone-600 bg-[#FAF9F5] border border-stone-900/10 rounded-lg px-3 py-2">
                Google Sign-In is ready on the backend. Add{' '}
                <code className="font-mono font-semibold text-stone-800">GOOGLE_CLIENT_ID</code>{' '}
                to <code className="font-mono font-semibold text-stone-800">server/.env</code> and
                restart the server to enable it.
              </p>
            )
          )}

          {googleConfig.enabled && (
            <div className="flex items-center gap-3 text-[11px] font-semibold text-stone-500 uppercase">
              <span className="h-px flex-1 bg-stone-900/12" />
              <span>or</span>
              <span className="h-px flex-1 bg-stone-900/12" />
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {isSignup && (
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">Display Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF9F5] border border-stone-900/15 text-sm"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="alex@example.com"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF9F5] border border-stone-900/15 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF9F5] border border-stone-900/15 text-sm"
              />
            </div>

            {isSignup && (
              <label className="flex items-start gap-2 text-xs text-stone-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consentChecked}
                  onChange={(e) => setConsentChecked(e.target.checked)}
                  required
                  className="mt-0.5 accent-[#D94826]"
                />
                <span>
                  I agree to the{' '}
                  <Link
                    to="/privacy"
                    onClick={closeAuthModal}
                    className="font-semibold text-[#D94826] hover:underline"
                  >
                    Privacy Policy
                  </Link>{' '}
                  and{' '}
                  <Link
                    to="/terms"
                    onClick={closeAuthModal}
                    className="font-semibold text-[#D94826] hover:underline"
                  >
                    Terms and Conditions
                  </Link>
                  , and consent to storing my name, email, and library data to run my account.
                </span>
              </label>
            )}

            <button
              type="submit"
              disabled={submitting || (isSignup && !consentChecked)}
              className="w-full py-3 rounded-lg bg-[#18181B] hover:bg-stone-800 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
            >
              {submitting ? 'Please wait...' : isSignup ? 'Create Account' : 'Sign In'}
            </button>

            <p className="text-center text-xs text-stone-600">
              {isSignup ? 'Already have an account?' : 'New to BentoBeats?'}{' '}
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setAuthMode(isSignup ? 'login' : 'signup');
                }}
                className="font-semibold text-[#D94826] hover:underline cursor-pointer"
              >
                {isSignup ? 'Sign In' : 'Create one'}
              </button>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
