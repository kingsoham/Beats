import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export default function ContactPage() {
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
        <h1 className="font-display font-bold text-3xl text-stone-900">Contact Us</h1>
        <p className="text-xs text-stone-500 mt-1">
          Reach out for support, data requests, or complaints.
        </p>
      </header>

      <section className="space-y-2 text-sm leading-relaxed">
        <h2 className="font-display font-bold text-lg text-stone-900">Business Details</h2>
        <ul className="space-y-1.5 bg-[#FAF9F5] border border-stone-900/10 rounded-lg p-4">
          <li><strong>Legal Business Name:</strong> [Legal Business Name]</li>
          <li><strong>Full Address:</strong> [Full Business Address]</li>
          <li><strong>Support Email:</strong> [Support Email]</li>
          <li><strong>Support Phone:</strong> [Support Phone Number]</li>
        </ul>
      </section>

      <section className="space-y-2 text-sm leading-relaxed">
        <h2 className="font-display font-bold text-lg text-stone-900">Grievance Officer</h2>
        <p>
          For consumer complaints or privacy requests under Indian IT (SPDI) Rules 2011 and
          E-Commerce Rules 2020. Complaints are acknowledged within 48 hours and resolved within 1
          month.
        </p>
        <ul className="space-y-1.5 bg-[#FAF9F5] border border-stone-900/10 rounded-lg p-4">
          <li><strong>Name:</strong> [Grievance Officer Name]</li>
          <li><strong>Designation:</strong> [Grievance Officer Designation]</li>
          <li><strong>Email:</strong> [Grievance Officer Email]</li>
          <li><strong>Phone:</strong> [Grievance Officer Phone Number]</li>
        </ul>
      </section>
    </article>
  );
}
