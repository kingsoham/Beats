import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Disc3,
  Search,
  Library,
  ListMusic,
  Compass,
  LogOut,
  Sparkles,
  Video,
  Headphones,
} from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { useLibraryStore } from '../store/useLibraryStore';
import { usePlayerStore } from '../store/usePlayerStore';
import { getBentoTheme } from '../utils/bentoColors';

export default function Navbar() {
  const [searchInput, setSearchInput] = useState('');
  const navigate = useNavigate();
  const { user, openAuthModal, logout } = useAuthStore();
  const resetLibrary = useLibraryStore((s) => s.resetLibrary);
  const { videoMode, toggleVideoMode } = usePlayerStore();

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchInput.trim();
    navigate(q ? `/search?q=${encodeURIComponent(q)}` : '/search');
  };

  const handleLogout = async () => {
    await logout();
    resetLibrary();
  };

  const navItems = [
    { to: '/', label: 'Discover', icon: Compass },
    { to: '/search', label: 'Explore', icon: Search },
    { to: '/library', label: 'Library', icon: Library },
    { to: '/playlists', label: 'Playlists', icon: ListMusic },
  ];

  const userTheme = getBentoTheme(user?.avatarColor || 'coral');

  return (
    <header className="sticky top-0 z-30 bg-[#F6F4EE]/90 backdrop-blur-md border-b border-stone-900/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        <NavLink to="/" className="flex items-center gap-2.5 group">
          <div className="w-10 h-10 rounded-2xl bg-[#FF6B4A] text-white flex items-center justify-center shadow-sm group-hover:rotate-12 transition-transform">
            <Disc3 className="w-5 h-5" />
          </div>
          <div>
            <span className="font-display font-bold text-lg tracking-tight block leading-none">
              BentoBeats
            </span>
            <span className="text-[11px] font-medium text-stone-500">Fresh Mixes</span>
          </div>
        </NavLink>

        <form onSubmit={handleSearch} className="order-3 md:order-2 w-full md:w-80 lg:w-96 relative">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search songs, artists, moods..."
            className="w-full pl-10 pr-4 py-2 rounded-full bg-white border border-stone-900/10 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF6B4A]/40 shadow-xs"
          />
        </form>

        <div className="order-2 md:order-3 flex items-center gap-2">
          <nav className="hidden sm:flex items-center gap-1 bg-white p-1 rounded-full border border-stone-900/10">
            {navItems.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                    isActive
                      ? 'bg-[#18181B] text-white'
                      : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
                  }`
                }
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>

          <button
            type="button"
            onClick={toggleVideoMode}
            title={
              videoMode
                ? 'Video On (YouTube enabled) — click to switch to Audio Only'
                : 'Audio Only (No Video, Ad-Free) — click to enable Video'
            }
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
              videoMode
                ? 'bg-[#FFE4DC] text-[#C83E20] border-[#FF6B4A]/30 hover:bg-[#FFD6CB]'
                : 'bg-[#DCF8EA] text-[#047857] border-[#10B981]/30 hover:bg-[#C6F2DC]'
            }`}
          >
            {videoMode ? (
              <>
                <Video className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Video On</span>
              </>
            ) : (
              <>
                <Headphones className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Audio Only</span>
              </>
            )}
          </button>

          {user ? (
            <div className="flex items-center gap-2 bg-white pl-1.5 pr-2.5 py-1 rounded-full border border-stone-900/10">
              <span
                className={`w-7 h-7 rounded-full ${userTheme.accent} flex items-center justify-center text-xs font-bold`}
              >
                {user.name.slice(0, 1).toUpperCase()}
              </span>
              <span className="text-xs font-semibold hidden lg:inline max-w-[100px] truncate">
                {user.name}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                title="Sign out"
                className="p-1 text-stone-400 hover:text-stone-900 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => openAuthModal('login')}
              className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#18181B] text-white text-xs font-semibold hover:bg-stone-800 transition-colors cursor-pointer shadow-xs"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#FBBF24]" />
              <span>Sign In</span>
            </button>
          )}
        </div>
      </div>

      {/* Mobile bottom-of-header nav strip */}
      <nav className="sm:hidden flex items-center justify-around px-2 pb-2 gap-1">
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold ${
                isActive ? 'bg-[#18181B] text-white' : 'bg-white text-stone-600 border border-stone-900/10'
              }`
            }
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </header>
  );
}
