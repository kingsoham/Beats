import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import {
  Play,
  Shuffle,
  CheckCircle2,
  ArrowLeft,
  UserPlus,
  UserCheck,
  User,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { usePlayerStore } from '../store/usePlayerStore';
import { useAuthStore } from '../store/useAuthStore';
import TrackRow from '../components/TrackRow';

function formatCount(n) {
  const num = Number(n) || 0;
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${Math.round(num / 1_000)}K`;
  return String(num);
}

export default function ArtistPage() {
  const { artistId } = useParams();
  const navigate = useNavigate();
  const [artist, setArtist] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [discTab, setDiscTab] = useState('albums');
  const [followPending, setFollowPending] = useState(false);

  const playTrack = usePlayerStore((s) => s.playTrack);
  const { user, openAuthModal } = useAuthStore();

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setDiscTab('albums');
    apiRequest(`/api/music/artist/${encodeURIComponent(artistId)}`)
      .then((res) => {
        if (!active) return;
        setArtist(res?.artist || null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err?.message || 'Unable to load artist profile.');
        setArtist(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [artistId, user]);

  const handleFollowToggle = async () => {
    if (!user) {
      openAuthModal('login');
      return;
    }
    if (!artist || followPending) return;
    setFollowPending(true);
    try {
      const res = await apiRequest(
        `/api/music/artist/${encodeURIComponent(artist.artistId)}/follow`,
        {
          method: 'POST',
          body: JSON.stringify({ name: artist.name, image: artist.image }),
        }
      );
      setArtist((prev) => (prev ? { ...prev, isFollowed: Boolean(res?.followed) } : prev));
    } finally {
      setFollowPending(false);
    }
  };

  const handleShufflePlay = () => {
    const songs = artist?.topSongs || [];
    if (songs.length === 0) return;
    const shuffled = [...songs].sort(() => Math.random() - 0.5);
    playTrack(shuffled[0], shuffled);
  };

  if (loading) {
    return (
      <div className="space-y-5">
        <div className="h-72 rounded-xl bg-stone-900/15" />
        <div className="h-64 rounded-xl bg-white border border-stone-900/10" />
      </div>
    );
  }

  if (error || !artist) {
    return (
      <div className="bento-card bg-white p-8 text-center">
        <p className="font-display font-bold text-lg text-stone-900">
          {error || 'Artist not found'}
        </p>
        <Link
          to="/search"
          className="inline-block mt-3 text-xs font-semibold text-[#D94826] hover:underline"
        >
          Back to Search
        </Link>
      </div>
    );
  }

  const topSongs = artist.topSongs || [];
  const albums = artist.topAlbums || [];
  const singles = artist.singles || [];
  const discographyItems = discTab === 'albums' ? albums : singles;
  const featuredIn = artist.featuredIn || [];
  const relatedArtists = artist.relatedArtists || [];

  return (
    <div className="space-y-6">
      {/* A. Artist Hero Section (dark charcoal scrim, zero purple) */}
      <section className="relative rounded-xl overflow-hidden bg-[#18181B] text-white border border-stone-900/20">
        {artist.image && (
          <img
            src={artist.image}
            alt={artist.name}
            className="absolute inset-0 w-full h-full object-cover opacity-35"
          />
        )}
        <div
          className="relative z-10 p-6 sm:p-10 flex flex-col justify-end min-h-[280px] sm:min-h-[320px]"
          style={{
            background:
              'linear-gradient(180deg, rgba(24,24,27,0.35) 0%, rgba(24,24,27,0.88) 75%, rgba(24,24,27,0.98) 100%)',
          }}
        >
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="self-start mb-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-stone-900/75 hover:bg-stone-900 text-xs font-semibold text-stone-200 border border-stone-700/60 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </button>

          <div className="flex flex-col sm:flex-row sm:items-end gap-6 mt-6">
            {artist.image ? (
              <img
                src={artist.image}
                alt={artist.name}
                className="w-28 h-28 sm:w-36 sm:h-36 rounded-full object-cover border-2 border-stone-700 shrink-0 bg-stone-800"
              />
            ) : (
              <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-full bg-stone-800 border-2 border-stone-700 flex items-center justify-center shrink-0">
                <User className="w-12 h-12 text-stone-400" />
              </div>
            )}

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-stone-300">
                {artist.isVerified && (
                  <span className="inline-flex items-center gap-1 text-[#38BDF8]">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Verified Artist</span>
                  </span>
                )}
                {!artist.isVerified && <span>{artist.dominantType || 'Artist'}</span>}
                {artist.dominantLanguage && <span>{artist.dominantLanguage}</span>}
              </div>

              <h1 className="font-display font-bold text-3xl sm:text-5xl tracking-tight text-white mt-1.5">
                {artist.name}
              </h1>

              <div className="flex flex-wrap items-center gap-4 text-xs text-stone-300 mt-2 tabular-nums">
                {artist.followerCount > 0 && (
                  <span>{formatCount(artist.followerCount)} followers</span>
                )}
                {artist.subtitle && <span>{artist.subtitle}</span>}
              </div>

              {artist.bio && (
                <p className="text-xs sm:text-sm text-stone-300 max-w-2xl mt-3 line-clamp-2">
                  {artist.bio}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2.5 mt-5">
                {topSongs.length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={() => playTrack(topSongs[0], topSongs)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#D94826] hover:bg-[#BE3B1C] text-white text-sm font-semibold cursor-pointer transition-colors"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      <span>Play</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleShufflePlay}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-white text-sm font-semibold border border-stone-600 cursor-pointer transition-colors"
                    >
                      <Shuffle className="w-4 h-4" />
                      <span>Shuffle</span>
                    </button>
                  </>
                )}

                <button
                  type="button"
                  disabled={followPending}
                  onClick={handleFollowToggle}
                  aria-pressed={Boolean(artist.isFollowed)}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold border cursor-pointer transition-colors disabled:opacity-60 ${
                    artist.isFollowed
                      ? 'bg-white text-stone-900 border-white'
                      : 'bg-transparent text-white border-stone-500 hover:border-white'
                  }`}
                >
                  {artist.isFollowed ? (
                    <>
                      <UserCheck className="w-4 h-4" />
                      <span>Following</span>
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-4 h-4" />
                      <span>Follow</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* B. Popular Songs */}
      <section className="bento-card bg-white p-6">
        <h2 className="font-display font-bold text-xl text-stone-900 mb-4">Popular Songs</h2>
        {topSongs.length === 0 ? (
          <p className="text-sm text-stone-600">No playable songs returned for this artist.</p>
        ) : (
          <div className="space-y-2">
            {topSongs.map((track, idx) => (
              <TrackRow key={track.trackId} track={track} list={topSongs} index={idx} />
            ))}
          </div>
        )}
      </section>

      {/* C. Discography */}
      {(albums.length > 0 || singles.length > 0) && (
        <section className="bento-card bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h2 className="font-display font-bold text-xl text-stone-900">Discography</h2>
            <div className="flex items-center gap-1 bg-[#F6F4EE] p-1 rounded-lg border border-stone-900/10">
              {albums.length > 0 && (
                <button
                  type="button"
                  onClick={() => setDiscTab('albums')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                    discTab === 'albums'
                      ? 'bg-[#18181B] text-white'
                      : 'text-stone-700 hover:text-stone-900'
                  }`}
                >
                  Albums ({albums.length})
                </button>
              )}
              {singles.length > 0 && (
                <button
                  type="button"
                  onClick={() => setDiscTab('singles')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                    discTab === 'singles'
                      ? 'bg-[#18181B] text-white'
                      : 'text-stone-700 hover:text-stone-900'
                  }`}
                >
                  Singles and EPs ({singles.length})
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
            {discographyItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(`/search?q=${encodeURIComponent(item.title)}`)}
                className="bento-card-interactive bg-[#FAF9F5] rounded-lg p-2.5 text-left border border-stone-900/10 cursor-pointer"
              >
                <div className="aspect-square rounded-md overflow-hidden bg-stone-200 mb-2">
                  <img
                    src={item.image}
                    alt={item.title}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                </div>
                <p className="text-xs font-semibold text-stone-900 truncate">{item.title}</p>
                <p className="text-[11px] text-stone-600 truncate">
                  {[item.year, item.language].filter(Boolean).join(' ') || 'Release'}
                </p>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* D. Featured In */}
      {featuredIn.length > 0 && (
        <section className="bento-card bg-[#ECECE7] p-6">
          <h2 className="font-display font-bold text-xl text-stone-900 mb-4">Featured In</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
            {featuredIn.map((pl) => (
              <button
                key={pl.id}
                type="button"
                onClick={() => navigate(`/search?q=${encodeURIComponent(pl.title)}`)}
                className="bento-card-interactive bg-white rounded-lg p-2.5 text-left border border-stone-900/10 cursor-pointer"
              >
                <div className="aspect-square rounded-md overflow-hidden bg-stone-200 mb-2">
                  <img
                    src={pl.image}
                    alt={pl.title}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                </div>
                <p className="text-xs font-semibold text-stone-900 truncate">{pl.title}</p>
                {pl.subtitle && (
                  <p className="text-[11px] text-stone-600 truncate">{pl.subtitle}</p>
                )}
              </button>
            ))}
          </div>
        </section>
      )}

      {/* E. Related Artists */}
      {relatedArtists.length > 0 && (
        <section className="bento-card bg-white p-6">
          <h2 className="font-display font-bold text-xl text-stone-900 mb-4">Related Artists</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4">
            {relatedArtists.map((rel) => (
              <button
                key={rel.id}
                type="button"
                onClick={() => navigate(`/artist/${encodeURIComponent(rel.id)}`)}
                className="flex flex-col items-center text-center p-2 rounded-lg hover:bg-[#FAF9F5] transition-colors cursor-pointer"
              >
                <img
                  src={rel.image}
                  alt={rel.name}
                  loading="lazy"
                  className="w-20 h-20 rounded-full object-cover bg-stone-200 border border-stone-900/10 mb-2"
                />
                <p className="text-xs font-semibold text-stone-900 truncate w-full">{rel.name}</p>
                <p className="text-[11px] text-stone-600 truncate w-full">{rel.description}</p>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
