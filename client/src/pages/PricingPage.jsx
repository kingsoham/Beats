import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export default function PricingPage() {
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
        <h1 className="font-display font-bold text-3xl text-stone-900">Pricing</h1>
        <p className="text-xs text-stone-500 mt-1">
          Clear pricing with no hidden charges or taxes.
        </p>
      </header>

      <section className="rounded-lg border border-stone-900/15 bg-[#FAF9F5] p-6 space-y-3">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-display font-bold text-2xl text-stone-900">Free Plan</h2>
          <p className="font-display font-bold text-3xl text-stone-900 tabular-nums">₹0</p>
        </div>
        <p className="text-sm text-stone-700">
          All features currently available on BentoBeats are free to use. There are no hidden fees,
          taxes, or paid subscriptions active at this time.
        </p>
        <ul className="list-disc pl-5 space-y-1 text-sm text-stone-700">
          <li>Search songs, artists, and albums</li>
          <li>Save favorite tracks and follow artists</li>
          <li>Create and reorder playlists</li>
          <li>View recent listening history and search history</li>
        </ul>
      </section>

      <p className="text-xs text-stone-600">
        If paid plans are introduced in the future, total prices including applicable GST will be
        shown clearly here before checkout. See our{' '}
        <Link to="/refund" className="font-semibold text-[#D94826] hover:underline">
          Refund and Cancellation Policy
        </Link>{' '}
        for details.
      </p>
    </article>
  );
}
