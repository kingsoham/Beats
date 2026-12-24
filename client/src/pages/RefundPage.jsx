import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export default function RefundPage() {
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
        <h1 className="font-display font-bold text-3xl text-stone-900">
          Refund and Cancellation Policy
        </h1>
        <p className="text-xs text-stone-500 mt-1">Last updated: December 25, 2026</p>
      </header>

      <section className="space-y-2 text-sm leading-relaxed">
        <h2 className="font-display font-bold text-lg text-stone-900">1. Current Service</h2>
        <p>
          BentoBeats is currently free to use and does not charge subscription fees or accept online
          payments. Because no payment is collected, there are no charges to refund.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed">
        <h2 className="font-display font-bold text-lg text-stone-900">2. Account Cancellation</h2>
        <p>
          You may stop using the service and sign out at any time. To request permanent deletion of
          your account and saved library data, email <strong>[Support Email]</strong>.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed">
        <h2 className="font-display font-bold text-lg text-stone-900">
          3. Future Paid Plans (Placeholder)
        </h2>
        <p>
          If <strong>[Legal Business Name]</strong> introduces paid plans in the future, the real
          refund and cancellation terms will be published here before any payment is accepted:
          <strong> [Insert your real refund window, cancellation steps, and processing timeline]</strong>.
        </p>
      </section>
    </article>
  );
}
