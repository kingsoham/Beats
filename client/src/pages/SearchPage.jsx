import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, Sparkles, Database, Youtube } from 'lucide-react';
import { apiRequest } from '../api/client';
import { usePlayerStore } from '../store/usePlayerStore';
import TrackRow from '../components/TrackRow';
import { getBentoTheme } from '../utils/bentoColors';

const QUICK_MOODS = [
  { label: 'Synthwave', query: 'synthwave', color: 'coral' },
  { label: 'Lo-Fi Beats', query: 'lofi beats', color: 'mint' },
  { label: 'Indie Pop', query: 'indie pop', color: 'amber' },
  { label: 'Nu Jazz', query: 'jazz', color: 'sky' },
  { label: 'Electronic', query: 'electronic', color: 'lilac' },
];

const SOURCE_FILTERS = [
  { id: 'auto', label: 'All Sources' },
  { id: 'youtube', label: 'YouTube Full' },
  { id: 'audius', label: 'Audius Full' },
  { id: 'jamendo', label: 'Jamendo' },
  { id: 'itunes', label: '30s Previews' },
];

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const videoMode = usePlayerStore((s) => s.videoMode);
  const aiAutoDj = usePlayerStore((s) => s.aiAutoDj);
  const initialQ = searchParams.get('q') || '';
  const initialGenre = searchParams.get('genre') || '';
  const initialSource = searchParams.get('source') || 'auto';

  const [query, setQuery] = useState(initialQ);
  const [results, setResults] = useState([]);
  const [meta, setMeta] = useState({
    provider: '',
    cached: false,
    youtubeConfigured: false,
  });
  const [loading, setLoading] = useState(false);

  const runSearch = async (qValue, genreValue = '', sourceValue = 'auto') => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (qValue) params.set('q', qValue);
      if (genreValue) params.set('genre', genreValue);
      const effectiveSource =
        sourceValue === 'auto' && !videoMode ? 'audio' : sourceValue;
      if (effectiveSource && effectiveSource !== 'auto') params.set('source', effectiveSource);
      params.set('limit', '18');
      const data = await apiRequest(`/api/music/search?${params.toString()}`);
      setResults(data.tracks || []);
      setMeta({
        provider: data.provider || 'api',
        cached: Boolean(data.cached),
        youtubeConfigured: Boolean(data.youtubeConfigured),
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const q = searchParams.get('q') || 'indie electronic';
    const g = searchParams.get('genre') || '';
    const src = searchParams.get('source') || 'auto';
    setQuery(searchParams.get('q') || '');
    runSearch(q, g, src);
  }, [searchParams, videoMode]);

  const updateParams = (patch) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(patch).forEach(([k, v]) => {
      if (v) next.set(k, v);
      else next.delete(k);
    });
    setSearchParams(next);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    updateParams({ q: query.trim() || '' });
  };

  return (
    <div className="space-y-5">
      <div className="bento-card bg-[#DFF1FF] p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="font-display font-bold text-2xl text-stone-900">Explore Catalog</h1>
            <p className="text-xs text-stone-600 mt-0.5">
              Proxied & cached through Express + MongoDB TrackCache
            </p>
          </div>

          <form onSubmit={handleSubmit} className="flex items-center gap-2 w-full md:w-auto">
            <div className="relative flex-1 md:w-80">
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search artist, track, album..."
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white border border-stone-900/10 text-sm focus:outline-none focus:ring-2 focus:ring-[#0EA5E9]/40"
              />
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-2xl bg-[#18181B] text-white text-sm font-bold hover:bg-stone-800 cursor-pointer"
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
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold ${theme.bg} border border-stone-900/10 hover:scale-105 transition-transform cursor-pointer`}
              >
                {m.label}
              </button>
            );
          })}
          {meta.provider && (
            <span className="ml-auto inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/80 text-[11px] font-semibold text-stone-700">
              <Database className="w-3 h-3 text-[#0EA5E9]" />
              Source: {meta.provider} {meta.cached ? '(MongoDB Cache Hit)' : '(Live Fetch)'}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 mt-3 pt-3 border-t border-stone-900/10">
          <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500 mr-1">
            Provider:
          </span>
          {SOURCE_FILTERS.map((sf) => {
            const active = initialSource === sf.id;
            return (
              <button
                key={sf.id}
                type="button"
                onClick={() => updateParams({ source: sf.id === 'auto' ? '' : sf.id })}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#18181B] text-white'
                    : 'bg-white/80 text-stone-700 hover:bg-white'
                }`}
              >
                {sf.id === 'youtube' && <Youtube className="w-3.5 h-3.5 text-[#FF5E3A]" />}
                <span>{sf.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {initialSource === 'youtube' && !meta.youtubeConfigured && !loading && (
        <div className="bento-card bg-[#FFE4DC] p-4 flex items-center gap-3 text-xs text-stone-800">
          <Youtube className="w-5 h-5 text-[#FF5E3A] shrink-0" />
          <p>
            <strong>YouTube API key not set yet:</strong> add{' '}
            <code className="px-1.5 py-0.5 rounded bg-white/80 font-mono">YOUTUBE_API_KEY</code>{' '}
            to <code className="px-1.5 py-0.5 rounded bg-white/80 font-mono">server/.env</code> and
            restart the backend to stream full-length YouTube music tracks in the embedded player.
          </p>
        </div>
      )}

      <div className="bento-card bg-white p-6">
        {initialGenre && (
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFF2C6] text-[#B45309] text-xs font-bold mb-4">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{initialGenre}</span>
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 animate-pulse">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-16 rounded-2xl bg-stone-100" />
            ))}
          </div>
        ) : results.length === 0 ? (
          <div className="text-center py-12">
            <p className="font-display font-bold text-lg text-stone-900">No matching tracks found</p>
            <p className="text-xs text-stone-500 mt-1">
              Try another artist, song title, or switch provider above.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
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
      </div>
    </div>
  );
}
