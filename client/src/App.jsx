import { useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { useAuthStore } from './store/useAuthStore';
import { useLibraryStore } from './store/useLibraryStore';
import Navbar from './components/Navbar';
import PlayerBar from './components/PlayerBar';
import AuthModal from './components/AuthModal';
import DiscoverPage from './pages/DiscoverPage';
import SearchPage from './pages/SearchPage';
import LibraryPage from './pages/LibraryPage';
import PlaylistsPage from './pages/PlaylistsPage';
import PlaylistDetailPage from './pages/PlaylistDetailPage';

export default function App() {
  const { hydrate, user } = useAuthStore();
  const fetchLibrary = useLibraryStore((s) => s.fetchLibrary);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (user) {
      fetchLibrary();
    }
  }, [user, fetchLibrary]);

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-[#F6F4EE] text-[#18181B] pb-32">
        <Navbar />
        <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6">
          <Routes>
            <Route path="/" element={<DiscoverPage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/library" element={<LibraryPage />} />
            <Route path="/playlists" element={<PlaylistsPage />} />
            <Route path="/playlists/:id" element={<PlaylistDetailPage />} />
          </Routes>
        </main>
        <PlayerBar />
        <AuthModal />
      </div>
    </BrowserRouter>
  );
}
