import { useState } from 'react';
import { X, Disc3 } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { useLibraryStore } from '../store/useLibraryStore';

export default function AuthModal() {
  const { authModalOpen, authMode, setAuthMode, closeAuthModal, login, signup } = useAuthStore();
  const fetchLibrary = useLibraryStore((s) => s.fetchLibrary);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!authModalOpen) return null;

  const isSignup = authMode === 'signup';

  const handleSubmit = async (e) => {
    e.preventDefault();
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
    } catch (err) {
      setError(err.message || 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl border border-stone-900/12 shadow-2xl overflow-hidden">
        <div className="bg-[#FFE4DC] px-6 py-5 flex items-center justify-between border-b border-stone-900/10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-[#FF6B4A] text-white flex items-center justify-center">
              <Disc3 className="w-5 h-5" />
            </div>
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
            className="p-1.5 rounded-full hover:bg-white/60 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="px-3.5 py-2.5 rounded-2xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
              {error}
            </div>
          )}

          {isSignup && (
            <div>
              <label className="block text-xs font-bold text-stone-600 mb-1">Display Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Rivera"
                className="w-full px-3.5 py-2.5 rounded-2xl bg-[#FAF9F5] border border-stone-900/12 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF6B4A]/40"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-stone-600 mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="alex@example.com"
              className="w-full px-3.5 py-2.5 rounded-2xl bg-[#FAF9F5] border border-stone-900/12 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF6B4A]/40"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-600 mb-1">Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="w-full px-3.5 py-2.5 rounded-2xl bg-[#FAF9F5] border border-stone-900/12 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF6B4A]/40"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-2xl bg-[#18181B] hover:bg-stone-800 text-white text-sm font-bold transition-colors cursor-pointer disabled:opacity-50"
          >
            {submitting ? 'Please wait...' : isSignup ? 'Join BentoBeats' : 'Sign In'}
          </button>

          <p className="text-center text-xs text-stone-500">
            {isSignup ? 'Already have an account?' : 'New to BentoBeats?'}{' '}
            <button
              type="button"
              onClick={() => {
                setError('');
                setAuthMode(isSignup ? 'login' : 'signup');
              }}
              className="font-bold text-[#FF6B4A] hover:underline cursor-pointer"
            >
              {isSignup ? 'Sign In' : 'Create one'}
            </button>
          </p>
        </form>
      </div>
    </div>
  );
}
