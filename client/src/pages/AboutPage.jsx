import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export default function AboutPage() {
  return (
    <article className="bento-card bg-white p-6 sm:p-10 max-w-3xl mx-auto space-y-6 text-stone-800">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-stone-900"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to Discover</span>
      </Link>

      <header className="border-b border-stone-900/10 pb-4">
        <h1 className="font-display font-bold text-3xl text-stone-900">About Us</h1>
      </header>

      <section className="space-y-3 text-sm leading-relaxed">
        <p>
          <strong>BentoBeats</strong> is a web-based music search, playlist, and playback
          application operated by <strong>[Legal Business Name]</strong>.
        </p>
        <p>
          It lets listeners search songs, artists, and albums, save favorite tracks, follow artists,
          build playlists, and track recent listening history in a clean interface across desktop
          and mobile browsers.
        </p>
        <p>
          Registered address: <strong>[Full Business Address]</strong>. For support or general
          inquiries, visit our{' '}
          <Link to="/contact" className="font-semibold text-[#D94826] hover:underline">
            Contact Us
          </Link>{' '}
          page.
        </p>
      </section>
    </article>
  );
}
