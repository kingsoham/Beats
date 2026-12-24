import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Search, Database, User, Disc3 } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuthStore } from '../store/useAuthStore';
import { usePlayerStore } from '../store/usePlayerStore';
import { saveSearchQuery } from '../utils/searchHistory';
import TrackRow from '../components/TrackRow';
import { getBentoTheme } from '../utils/bentoColors';

const QUICK_MOODS = [
  { label: 'Bollywood Hits', query: 'arijit singh hindi hits', color: 'coral' },
  { label: 'Lo-Fi Beats', query: 'lofi chill hindi beats', color: 'mint' },
  { label: 'Indie Pop', query: 'indian indie pop', color: 'amber' },
  { label: 'Punjabi', query: 'punjabi hits', color: 'sky' },
  { label: 'Electronic', query: 'electronic dance hits', color: 'lilac' },
];

const LANGUAGES = [
  { id: '', label: 'All Languages' },
  { id: 'hindi', label: 'Hindi' },
  { id: 'english', label: 'English' },
  { id: 'punjabi', label: 'Punjabi' },
  { id: 'tamil', label: 'Tamil' },
  { id: 'telugu', label: 'Telugu' },
];

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const aiAutoDj = usePlayerStore((s) => s.aiAutoDj);

  const initialQ = searchParams.get('q') || '';
  const initialGenre = searchParams.get('genre') || '';
  const initialLanguage = searchParams.get('language') || '';

  const [query, setQuery] = useState(initialQ);
  const [results, setResults] = useState([]);
  const [artists, setArtists] = useState([]);
  const [albums, setAlbums] = useState([]);
  const [didYouMean, setDidYouMean] = useState(null);
  const [meta, setMeta] = useState({ provider: '', cached: false });
  const [loading, setLoading] = useState(false);

  const runSearch = async (qValue, genreValue = '', langValue = '') => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (qValue) params.set('q', qValue);
      if (genreValue) params.set('genre', genreValue);
      if (langValue) params.set('language', langValue);
      params.set('limit', '18');

      const [searchData, acData] = await Promise.all([
        apiRequest(`/api/music/search?${params.toString()}`),
        qValue
          ? apiRequest(`/api/music/autocomplete?q=${encodeURIComponent(qValue)}`).catch(() => null)
          : Promise.resolve(null),
      ]);

      setResults(searchData.tracks || []);
      setArtists(acData?.artists || []);
      setAlbums(acData?.albums || []);
      setDidYouMean(acData?.didYouMean || null);
      setMeta({
        provider: searchData.provider || 'jiosaavn',
        cached: Boolean(searchData.cached),
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const q = searchParams.get('q') || 'trending hindi hits';
    const g = searchParams.get('genre') || '';
    const lang = searchParams.get('language') || '';
    setQuery(searchParams.get('q') || '');
    runSearch(q, g, lang);
  }, [searchParams]);

  const updateParams = (patch) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(patch).forEach(([k, v]) => {
      if (v) next.set(k, v);
      else next.delete(k);
    });
    setSearchParams(next);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const clean = query.trim();
    if (clean) {
      await saveSearchQuery(clean, Boolean(user));
    }
    updateParams({ q: clean || '' });
  };

  return (
    <div className="space-y-5">
      <div className="bento-card bg-[#E4EEF5] p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="font-display font-bold text-2xl text-stone-900">Search Catalog</h1>
            <p className="text-xs text-stone-600 mt-0.5">
              Find full-length tracks, artists, and albums
            </p>
          </div>

          <form onSubmit={handleSubmit} className="flex items-center gap-2 w-full md:w-auto">
            <div className="relative flex-1 md:w-80">
              <Search className="w-4 h-4 text-stone-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                aria-label="Search artist, track, or album"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search artist, track, album"
                className="w-full pl-9 pr-4 py-2.5 rounded-lg bg-white border border-stone-900/15 text-sm text-stone-900 placeholder:text-stone-500"
              />
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-lg bg-[#18181B] text-white text-sm font-semibold hover:bg-stone-800 cursor-pointer transition-colors"
            >
              Search
            </button>
          </form>
        </div>

        <div className="flex flex-wrap items-center gap-2 mt-4">
          {QUICK_MOODS.map((m) => {
            const theme = getBentoTheme(m.color);
            return (
              <button
                key={m.label}
                type="button"
                onClick={() => updateParams({ q: m.query, genre: m.label })}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold ${theme.bg} border border-stone-900/12 hover:border-stone-900/30 transition-colors cursor-pointer`}
              >
                {m.label}
              </button>
            );
          })}
          {meta.provider && (
            <span className="ml-auto inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white text-[11px] font-medium text-stone-700 border border-stone-900/10">
              <Database className="w-3 h-3 text-[#0369A1]" />
              {meta.cached ? 'Cached result' : 'Live search'}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 mt-3 pt-3 border-t border-stone-900/10">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-600 mr-1">
            Language:
          </span>
          {LANGUAGES.map((lang) => {
            const active = initialLanguage === lang.id;
            return (
              <button
                key={lang.id || 'all'}
                type="button"
                onClick={() => updateParams({ language: lang.id })}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#18181B] text-white'
                    : 'bg-white text-stone-700 border border-stone-900/12 hover:border-stone-900/30'
                }`}
              >
                {lang.label}
              </button>
            );
          })}
        </div>
      </div>

      {didYouMean && !loading && (
        <div className="bento-card bg-[#FAF0D7] px-5 py-3 text-sm flex items-center gap-2">
          <span className="text-stone-700">Did you mean:</span>
          <button
            type="button"
            onClick={() => updateParams({ q: didYouMean, genre: '' })}
            className="font-semibold text-[#9A2F16] hover:underline cursor-pointer"
          >
            {didYouMean}
          </button>
        </div>
      )}

      {/* Matching Artists */}
      {!loading && artists.length > 0 && (
        <section className="bento-card bg-white p-6">
          <h2 className="font-display font-bold text-lg text-stone-900 mb-3">Artists</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {artists.map((artist) => (
              <button
                key={artist.id}
                type="button"
                onClick={() => navigate(`/artist/${encodeURIComponent(artist.id)}`)}
                className="flex flex-col items-center text-center p-3 rounded-lg bg-[#FAF9F5] border border-stone-900/10 hover:border-stone-900/30 transition-colors cursor-pointer"
              >
                {artist.image ? (
                  <img
                    src={artist.image}
                    alt={artist.name}
                    className="w-16 h-16 rounded-full object-cover bg-stone-200 mb-2 border border-stone-900/10"
                  />
                ) : (
                  <span className="w-16 h-16 rounded-full bg-stone-200 flex items-center justify-center mb-2">
                    <User className="w-6 h-6 text-stone-500" />
                  </span>
                )}
                <p className="text-xs font-semibold text-stone-900 truncate w-full">{artist.name}</p>
                <p className="text-[11px] text-stone-600 truncate w-full">{artist.description}</p>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Songs */}
      <section>
        <div className="flex items-center justify-between gap-2 pb-3 mb-2 border-b border-stone-900/10">
          <h2 className="font-display font-bold text-xl text-stone-900">Songs</h2>
          {initialGenre && (
            <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-[#FAF0D7] text-[#78350F] text-xs font-semibold">
              {initialGenre}
            </span>
          )}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-16 rounded-lg bg-stone-200/70" />
            ))}
          </div>
        ) : results.length === 0 ? (
          <div className="text-center py-12">
            <p className="font-display font-bold text-lg text-stone-900">No matching tracks found</p>
            <p className="text-xs text-stone-600 mt-1">
              Try another artist or song title.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-8 gap-y-0.5">
            {results.map((track, idx) => (
              <TrackRow
                key={track.trackId}
                track={track}
                list={aiAutoDj ? null : results}
                index={idx}
              />
            ))}
          </div>
        )}
      </section>

      {/* Matching Albums */}
      {!loading && albums.length > 0 && (
        <section className="bento-card bg-white p-6">
          <h2 className="font-display font-bold text-lg text-stone-900 mb-3">Albums</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            {albums.map((album) => (
              <button
                key={album.id}
                type="button"
                onClick={() => updateParams({ q: album.title, genre: '' })}
                className="bento-card-interactive bg-[#FAF9F5] rounded-lg p-2.5 text-left border border-stone-900/10 cursor-pointer"
              >
                <div className="aspect-square rounded-md overflow-hidden bg-stone-200 mb-2 flex items-center justify-center">
                  {album.image ? (
                    <img
                      src={album.image}
                      alt={album.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Disc3 className="w-6 h-6 text-stone-500" />
                  )}
                </div>
                <p className="text-xs font-semibold text-stone-900 truncate">{album.title}</p>
                <p className="text-[11px] text-stone-600 truncate">
                  {[album.artist, album.year].filter(Boolean).join(' ') || 'Album'}
                </p>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
