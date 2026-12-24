import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export default function TermsPage() {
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
        <h1 className="font-display font-bold text-3xl text-stone-900">Terms and Conditions</h1>
        <p className="text-xs text-stone-500 mt-1">Last updated: December 25, 2026</p>
      </header>

      <section className="space-y-2 text-sm leading-relaxed">
        <h2 className="font-display font-bold text-lg text-stone-900">1. Acceptance of Terms</h2>
        <p>
          By accessing or using BentoBeats, operated by <strong>[Legal Business Name]</strong>, you
          agree to these Terms and Conditions. If you do not agree, do not use the service.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed">
        <h2 className="font-display font-bold text-lg text-stone-900">2. User Accounts</h2>
        <p>
          You are responsible for keeping your password and account credentials confidential and for
          all activity under your account. Do not attempt to access another user&apos;s playlists,
          favorites, or search history.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed">
        <h2 className="font-display font-bold text-lg text-stone-900">3. Audio Content and Rights</h2>
        <p>
          BentoBeats does not host copyrighted music files on its own servers. Track metadata and
          audio stream URLs are retrieved from external providers. All copyrights, trademarks, and
          recording rights belong to their respective owners. Use this service only for personal,
          non-commercial listening.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed">
        <h2 className="font-display font-bold text-lg text-stone-900">4. Acceptable Use</h2>
        <p>
          You may not scrape, redistribute, or resell audio streams, overload the API with automated
          traffic, submit malicious payloads, or violate any applicable laws.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed">
        <h2 className="font-display font-bold text-lg text-stone-900">5. Availability and Liability</h2>
        <p>
          The service is provided as-is without warranties of uninterrupted availability. Third-party
          stream endpoints may change or become unavailable without notice. To the maximum extent
          permitted by law, <strong>[Legal Business Name]</strong> is not liable for indirect or
          consequential losses arising from use of the service.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed">
        <h2 className="font-display font-bold text-lg text-stone-900">6. Governing Law</h2>
        <p>
          These terms are governed by the laws of India. Any disputes are subject to the exclusive
          jurisdiction of the courts in <strong>[City, State, India]</strong>.
        </p>
      </section>
    </article>
  );
}
