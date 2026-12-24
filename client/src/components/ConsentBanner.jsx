import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

const CONSENT_KEY = 'bentobeats_cookie_consent';

export default function ConsentBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(CONSENT_KEY);
      if (!saved) setVisible(true);
    } catch {
      setVisible(false);
    }
  }, []);

  if (!visible) return null;

  const choose = (value) => {
    try {
      localStorage.setItem(CONSENT_KEY, value);
    } catch {
      // ignore storage errors
    }
    setVisible(false);
  };

  return (
    <div
      role="dialog"
      aria-label="Cookie and storage consent"
      className="fixed bottom-20 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-md z-50 bg-[#18181B] text-stone-100 rounded-xl border border-stone-700 p-4 shadow-xl"
    >
      <p className="text-xs leading-relaxed text-stone-200">
        We use essential browser storage to keep you signed in and save playback preferences. We do
        not load advertising pixels or analytics trackers unless you accept. Read our{' '}
        <Link to="/privacy" className="underline text-white hover:text-[#F97316]">
          Privacy Policy
        </Link>
        .
      </p>
      <div className="mt-3 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => choose('rejected')}
          className="px-3.5 py-1.5 rounded-md bg-stone-800 hover:bg-stone-700 text-xs font-semibold text-stone-200 border border-stone-600 cursor-pointer transition-colors"
        >
          Reject
        </button>
        <button
          type="button"
          onClick={() => choose('accepted')}
          className="px-3.5 py-1.5 rounded-md bg-[#D94826] hover:bg-[#BE3B1C] text-xs font-semibold text-white cursor-pointer transition-colors"
        >
          Accept
        </button>
      </div>
    </div>
  );
}
