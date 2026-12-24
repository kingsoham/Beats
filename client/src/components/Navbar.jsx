import { NavLink } from 'react-router-dom';
import {
  Library,
  ListMusic,
  Compass,
  LogOut,
  User,
  Search,
} from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { useLibraryStore } from '../store/useLibraryStore';
import { getBentoTheme } from '../utils/bentoColors';
import SearchBar from './SearchBar';

export default function Navbar() {
  const { user, openAuthModal, logout } = useAuthStore();
  const resetLibrary = useLibraryStore((s) => s.resetLibrary);

  const handleLogout = async () => {
    await logout();
    resetLibrary();
  };

  const navItems = [
    { to: '/', label: 'Discover', icon: Compass },
    { to: '/search', label: 'Search', icon: Search },
    { to: '/library', label: 'Library', icon: Library },
    { to: '/playlists', label: 'Playlists', icon: ListMusic },
  ];

  const userTheme = getBentoTheme(user?.avatarColor || 'coral');

  return (
    <header className="sticky top-0 z-30 bg-[#F6F4EE]/95 backdrop-blur-sm border-b border-stone-900/12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        <NavLink to="/" className="flex items-center gap-2.5">
          <img
            src="/logo.png"
            alt="BentoBeats logo"
            className="w-9 h-9 rounded-lg object-contain bg-white border border-stone-900/10 p-0.5"
          />
          <div>
            <span className="font-display font-bold text-lg tracking-tight block leading-none">
              BentoBeats
            </span>
            <span className="text-[11px] font-medium text-stone-500">Music Player</span>
          </div>
        </NavLink>

        <SearchBar />

        <div className="order-2 md:order-3 flex items-center gap-2">
          <nav aria-label="Primary" className="hidden sm:flex items-center gap-1 bg-white p-1 rounded-lg border border-stone-900/12">
            {navItems.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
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

          {user ? (
            <div className="flex items-center gap-2 bg-white pl-1.5 pr-2.5 py-1 rounded-lg border border-stone-900/12">
              {user.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.name}
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 rounded-md object-cover border border-stone-900/10"
                />
              ) : (
                <span
                  className={`w-7 h-7 rounded-md ${userTheme.accent} flex items-center justify-center text-xs font-bold`}
                >
                  {user.name.slice(0, 1).toUpperCase()}
                </span>
              )}
              <span className="text-xs font-semibold hidden lg:inline max-w-[100px] truncate">
                {user.name}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                title="Sign out"
                aria-label="Sign out"
                className="p-1.5 rounded-md text-stone-600 hover:text-stone-900 hover:bg-stone-100 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => openAuthModal('login')}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#18181B] text-white text-xs font-semibold hover:bg-stone-800 transition-colors cursor-pointer"
            >
              <User className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </button>
          )}
        </div>
      </div>

      {/* Mobile bottom-of-header nav strip */}
      <nav aria-label="Mobile" className="sm:hidden flex items-center justify-around px-2 pb-2 gap-1">
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex items-center justify-center gap-1.5 flex-1 px-2.5 py-2 rounded-md text-xs font-semibold ${
                isActive ? 'bg-[#18181B] text-white' : 'bg-white text-stone-700 border border-stone-900/12'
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
