import { Link } from 'react-router-dom';

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="max-w-7xl w-full mx-auto px-4 sm:px-6 mt-12 pt-6 pb-8 border-t border-stone-900/10 text-xs text-stone-600 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="font-semibold text-stone-800">
            {year} [Legal Business Name]
          </p>
          <p className="text-[11px] text-stone-500 mt-0.5">
            [Full Business Address] · Support: [Support Email]
          </p>
        </div>
        <nav className="flex flex-wrap items-center gap-x-4 gap-y-1.5" aria-label="Footer navigation">
          <Link to="/about" className="hover:text-stone-900 underline-offset-4 hover:underline">
            About Us
          </Link>
          <Link to="/contact" className="hover:text-stone-900 underline-offset-4 hover:underline">
            Contact Us
          </Link>
          <Link to="/pricing" className="hover:text-stone-900 underline-offset-4 hover:underline">
            Pricing
          </Link>
          <Link to="/privacy" className="hover:text-stone-900 underline-offset-4 hover:underline">
            Privacy Policy
          </Link>
          <Link to="/terms" className="hover:text-stone-900 underline-offset-4 hover:underline">
            Terms and Conditions
          </Link>
          <Link to="/refund" className="hover:text-stone-900 underline-offset-4 hover:underline">
            Refund Policy
          </Link>
        </nav>
      </div>
    </footer>
  );
}
