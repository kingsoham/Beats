import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Play,
  Clock,
  X,
  ArrowRight,
  Disc3,
  User,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuthStore } from '../store/useAuthStore';
import { usePlayerStore } from '../store/usePlayerStore';
import {
  fetchSearchHistory,
  saveSearchQuery,
  removeSearchHistoryItem,
  clearAllSearchHistory,
} from '../utils/searchHistory';

function HighlightMatch({ text = '', query = '' }) {
  const cleanQ = query.trim();
  if (!cleanQ) return text;
  const idx = text.toLowerCase().indexOf(cleanQ.toLowerCase());
  if (idx === -1) return text;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="bg-[#D94826]/30 text-white rounded-xs px-0.5">{text.slice(idx, idx + cleanQ.length)}</mark>
      {text.slice(idx + cleanQ.length)}
    </>
  );
}

export default function SearchBar() {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [results, setResults] = useState({
    didYouMean: null,
    songs: [],
    artists: [],
    albums: [],
    suggestions: [],
  });
  const [history, setHistory] = useState([]);

  const containerRef = useRef(null);
  const abortRef = useRef(null);
  const navigate = useNavigate();

  const user = useAuthStore((s) => s.user);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const isAuthenticated = Boolean(user);

  // Reload history whenever auth state changes so user histories never leak
  useEffect(() => {
    let active = true;
    fetchSearchHistory(isAuthenticated).then((items) => {
      if (active) setHistory(items);
    });
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  // Close on click outside or Escape
  useEffect(() => {
    if (!open) return undefined;
    const onOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  // Debounced live autocomplete fetch
  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults({ didYouMean: null, songs: [], artists: [], albums: [], suggestions: [] });
      setLoading(false);
      setError('');
      return undefined;
    }

    const timer = setTimeout(async () => {
      if (abortRef.current) abortRef.current.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setLoading(true);
      setError('');
      try {
        const data = await apiRequest(
          `/api/music/autocomplete?q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal }
        );
        setResults({
          didYouMean: data?.didYouMean || null,
          songs: Array.isArray(data?.songs) ? data.songs : [],
          artists: Array.isArray(data?.artists) ? data.artists : [],
          albums: Array.isArray(data?.albums) ? data.albums : [],
          suggestions: Array.isArray(data?.suggestions) ? data.suggestions : [],
        });
      } catch (err) {
        if (err?.name !== 'AbortError') {
          setError('Unable to load suggestions right now.');
        }
      } finally {
        setLoading(false);
      }
    }, 220);

    return () => clearTimeout(timer);
  }, [query]);

  const goToSearch = async (term) => {
    const clean = String(term || '').trim();
    setOpen(false);
    if (!clean) {
      navigate('/search');
      return;
    }
    setQuery(clean);
    await saveSearchQuery(clean, isAuthenticated);
    const updated = await fetchSearchHistory(isAuthenticated);
    setHistory(updated);
    navigate(`/search?q=${encodeURIComponent(clean)}`);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    goToSearch(query);
  };

  const handleRemoveHistory = async (e, id) => {
    e.stopPropagation();
    const next = await removeSearchHistoryItem(id, isAuthenticated);
    setHistory(next);
  };

  const handleClearHistory = async () => {
    const next = await clearAllSearchHistory(isAuthenticated);
    setHistory(next);
  };

  const handlePlaySong = async (song) => {
    setOpen(false);
    playTrack(song, results.songs);
    await saveSearchQuery(song.title, isAuthenticated);
    const updated = await fetchSearchHistory(isAuthenticated);
    setHistory(updated);
  };

  const handleOpenArtist = async (artist) => {
    setOpen(false);
    setQuery(artist.name);
    await saveSearchQuery(artist.name, isAuthenticated);
    const updated = await fetchSearchHistory(isAuthenticated);
    setHistory(updated);
    navigate(`/artist/${encodeURIComponent(artist.id)}`);
  };

  const trimmed = query.trim();
  const hasAnyResults =
    results.songs.length > 0 ||
    results.artists.length > 0 ||
    results.albums.length > 0 ||
    results.suggestions.length > 0;

  return (
    <div ref={containerRef} className="order-3 md:order-2 w-full md:w-80 lg:w-[420px] relative">
      <form onSubmit={handleSubmit} className="relative">
        <Search className="w-4 h-4 text-stone-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          aria-label="Search songs, artists, or albums"
          aria-expanded={open}
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!open) setOpen(true);
          }}
          placeholder="Search songs, artists, albums"
          className="w-full pl-9 pr-9 py-2.5 rounded-lg bg-white border border-stone-900/18 text-sm text-stone-900 placeholder:text-stone-500"
        />
        {query && (
          <button
            type="button"
            aria-label="Clear search input"
            onClick={() => setQuery('')}
            className="p-1 rounded text-stone-500 hover:text-stone-900 absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </form>

      {open && (
        <div
          role="listbox"
          data-lenis-prevent
          className="absolute left-0 right-0 top-full mt-2 bg-[#18181B] text-stone-100 rounded-xl border border-stone-700/80 shadow-2xl overflow-hidden z-50 max-h-[75vh] overflow-y-auto overscroll-contain"
        >
          {/* Empty query -> Recent searches */}
          {!trimmed ? (
            <div className="p-3">
              <div className="flex items-center justify-between px-2 pb-2 border-b border-stone-800">
                <span className="text-[11px] font-bold uppercase tracking-wider text-stone-400">
                  Recent Searches
                </span>
                {history.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearHistory}
                    className="text-[11px] font-semibold text-stone-400 hover:text-white cursor-pointer"
                  >
                    Clear All
                  </button>
                )}
              </div>

              {history.length === 0 ? (
                <p className="text-xs text-stone-400 px-2 py-4">
                  Start typing to search songs, artists, or albums.
                </p>
              ) : (
                <div className="mt-1 space-y-0.5">
                  {history.map((item) => (
                    <div
                      key={item._id}
                      className="flex items-center justify-between gap-2 px-2 py-2 rounded-lg hover:bg-stone-800/80 transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => goToSearch(item.query)}
                        className="flex items-center gap-2.5 flex-1 min-w-0 text-left text-xs text-stone-200 cursor-pointer"
                      >
                        <Clock className="w-3.5 h-3.5 text-stone-500 shrink-0" />
                        <span className="truncate">{item.query}</span>
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove ${item.query} from search history`}
                        onClick={(e) => handleRemoveHistory(e, item._id)}
                        className="p-1 rounded text-stone-500 hover:text-white hover:bg-stone-700 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : loading ? (
            <div className="p-4 space-y-3" aria-busy="true">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-md bg-stone-800 shrink-0" />
                  <div className="flex-1 space-y-1.5">
                    <div className="h-3 w-2/3 rounded bg-stone-800" />
                    <div className="h-2.5 w-1/3 rounded bg-stone-800/70" />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="p-4 text-xs text-stone-300">{error}</div>
          ) : !hasAnyResults ? (
            <div className="p-5 text-center">
              <p className="text-sm font-semibold text-stone-200">No matches for &quot;{trimmed}&quot;</p>
              <p className="text-xs text-stone-400 mt-1">Try another spelling or artist name.</p>
            </div>
          ) : (
            <div className="divide-y divide-stone-800">
              {/* Did you mean */}
              {results.didYouMean && (
                <div className="px-4 py-2.5 bg-stone-900/90 text-xs flex items-center gap-2">
                  <span className="text-stone-400">Did you mean:</span>
                  <button
                    type="button"
                    onClick={() => goToSearch(results.didYouMean)}
                    className="font-semibold text-[#F97316] hover:underline cursor-pointer"
                  >
                    {results.didYouMean}
                  </button>
                </div>
              )}

              {/* A. Songs */}
              {results.songs.length > 0 && (
                <div className="p-2.5">
                  <p className="px-2 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-stone-400">
                    Songs
                  </p>
                  <div className="space-y-0.5">
                    {results.songs.map((song) => (
                      <div
                        key={song.trackId}
                        className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-stone-800 transition-colors"
                      >
                        <img
                          src={song.coverUrl}
                          alt={song.title}
                          className="w-10 h-10 rounded-md object-cover bg-stone-800 shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-white truncate">
                            <HighlightMatch text={song.title} query={trimmed} />
                          </p>
                          <p className="text-xs text-stone-400 truncate">
                            <HighlightMatch text={song.artist} query={trimmed} />
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handlePlaySong(song)}
                          aria-label={`Play ${song.title}`}
                          className="p-2 rounded-md bg-[#D94826] hover:bg-[#BE3B1C] text-white shrink-0 cursor-pointer transition-colors"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* B. Artists */}
              {results.artists.length > 0 && (
                <div className="p-2.5">
                  <p className="px-2 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-stone-400">
                    Artists
                  </p>
                  <div className="space-y-0.5">
                    {results.artists.map((artist) => (
                      <button
                        key={artist.id}
                        type="button"
                        onClick={() => handleOpenArtist(artist)}
                        className="w-full flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-stone-800 transition-colors text-left cursor-pointer"
                      >
                        {artist.image ? (
                          <img
                            src={artist.image}
                            alt={artist.name}
                            className="w-10 h-10 rounded-full object-cover bg-stone-800 shrink-0 border border-stone-700"
                          />
                        ) : (
                          <span className="w-10 h-10 rounded-full bg-stone-800 flex items-center justify-center shrink-0">
                            <User className="w-4 h-4 text-stone-400" />
                          </span>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-white truncate">
                            <HighlightMatch text={artist.name} query={trimmed} />
                          </p>
                          <p className="text-xs text-stone-400 truncate">{artist.description}</p>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-stone-500 shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* C. Albums */}
              {results.albums.length > 0 && (
                <div className="p-2.5">
                  <p className="px-2 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-stone-400">
                    Albums
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                    {results.albums.map((album) => (
                      <button
                        key={album.id}
                        type="button"
                        onClick={() => goToSearch(album.title)}
                        className="flex items-center gap-2.5 px-2 py-2 rounded-lg hover:bg-stone-800 transition-colors text-left cursor-pointer"
                      >
                        {album.image ? (
                          <img
                            src={album.image}
                            alt={album.title}
                            className="w-9 h-9 rounded-md object-cover bg-stone-800 shrink-0"
                          />
                        ) : (
                          <span className="w-9 h-9 rounded-md bg-stone-800 flex items-center justify-center shrink-0">
                            <Disc3 className="w-4 h-4 text-stone-400" />
                          </span>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-white truncate">{album.title}</p>
                          <p className="text-[11px] text-stone-400 truncate">
                            {album.artist || album.year || 'Album'}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* D. Search Suggestions */}
              {results.suggestions.length > 0 && (
                <div className="p-2.5">
                  <p className="px-2 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-stone-400">
                    Suggestions
                  </p>
                  <div className="flex flex-wrap gap-1.5 px-2">
                    {results.suggestions.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => goToSearch(term)}
                        className="px-2.5 py-1 rounded-md bg-stone-800 hover:bg-stone-700 text-xs text-stone-200 cursor-pointer transition-colors"
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Footer: See All Results */}
              <div className="p-2 bg-stone-900">
                <button
                  type="button"
                  onClick={() => goToSearch(trimmed)}
                  className="w-full py-2 px-3 rounded-lg bg-stone-800 hover:bg-stone-700 text-xs font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <span>See All Results for &quot;{trimmed}&quot;</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
