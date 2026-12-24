import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export default function PrivacyPage() {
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
        <h1 className="font-display font-bold text-3xl text-stone-900">Privacy Policy</h1>
        <p className="text-xs text-stone-500 mt-1">Last updated: December 25, 2026</p>
      </header>

      <section className="space-y-2 text-sm leading-relaxed">
        <h2 className="font-display font-bold text-lg text-stone-900">1. Who We Are</h2>
        <p>
          This website is operated by <strong>[Legal Business Name]</strong>, located at{' '}
          <strong>[Full Business Address]</strong>. This policy explains what personal data we
          collect, why we collect it, who we share it with, and how you can exercise your rights
          under the Information Technology Act, 2000 (SPDI Rules, 2011) and the Digital Personal
          Data Protection Act, 2023 (DPDP Act).
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed">
        <h2 className="font-display font-bold text-lg text-stone-900">2. Data We Collect and Why</h2>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            <strong>Account details:</strong> Display name, email address, and either a hashed
            password (local signup) or Google account ID and profile picture URL (if you choose
            Google Sign-In). Used only to create and secure your account.
          </li>
          <li>
            <strong>Library activity:</strong> Saved favorites, playlists, followed artists, play
            history, and search history. Used only to display your library and improve your search
            results.
          </li>
          <li>
            <strong>Browser storage:</strong> We store your session token, playback preferences,
            cookie consent choice, and (when signed out) recent searches in local storage. We do
            not use advertising pixels or cross-site tracking cookies.
          </li>
        </ul>
      </section>

      <section className="space-y-2 text-sm leading-relaxed">
        <h2 className="font-display font-bold text-lg text-stone-900">3. Third-Party Services</h2>
        <p>The app connects to the following external services to function:</p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            <strong>Google Identity Services (optional):</strong> Used only when you click
            &quot;Continue with Google&quot; to verify your identity.
          </li>
          <li>
            <strong>Google Fonts:</strong> Loads display and body fonts (your browser may share
            standard HTTP metadata such as IP address).
          </li>
          <li>
            <strong>Upstream music endpoints and CDN (JioSaavn / saavncdn.com):</strong> Search
            queries are sent from our server to retrieve track metadata, and audio/artwork files are
            loaded directly by your browser from the upstream CDN.
          </li>
          <li>
            <strong>Gemini API (optional):</strong> Disabled unless configured by the operator. If
            enabled, track titles/artists are sent to generate mood/search keywords.
          </li>
        </ul>
        <p>We do not sell, rent, or trade your personal information to third parties.</p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed">
        <h2 className="font-display font-bold text-lg text-stone-900">4. Data Retention and Your Rights</h2>
        <p>
          We keep your account data until you delete it or request account deletion. Cached search
          results expire automatically via database TTL indexes (15 to 30 minutes).
        </p>
        <p>
          You can remove favorites, delete playlists, clear search history, and unfollow artists
          directly inside the app. To request a copy, correction, or permanent deletion of your
          account data, contact our Grievance Officer below.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed border-t border-stone-900/10 pt-5">
        <h2 className="font-display font-bold text-lg text-stone-900">5. Grievance Officer</h2>
        <p>
          In accordance with the IT (SPDI) Rules 2011 and Consumer Protection (E-Commerce) Rules
          2020, complaints will be acknowledged within 48 hours and resolved within 1 month.
        </p>
        <ul className="space-y-1 text-sm bg-[#FAF9F5] border border-stone-900/10 rounded-lg p-4">
          <li><strong>Name:</strong> [Grievance Officer Name]</li>
          <li><strong>Designation:</strong> [Grievance Officer Designation]</li>
          <li><strong>Email:</strong> [Grievance Officer Email]</li>
          <li><strong>Phone:</strong> [Grievance Officer Phone Number]</li>
          <li><strong>Address:</strong> [Full Business Address]</li>
        </ul>
      </section>
    </article>
  );
}
