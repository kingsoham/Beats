export const BENTO_PALETTE = {
  coral: {
    bg: 'bg-[#FBEAE4]',
    accent: 'bg-[#D94826] text-white',
    pill: 'bg-[#D94826]/12 text-[#9A2F16]',
    dot: 'bg-[#D94826]',
    ring: 'ring-[#D94826]',
    label: 'Terracotta',
  },
  mint: {
    bg: 'bg-[#E3F2EA]',
    accent: 'bg-[#0F766E] text-white',
    pill: 'bg-[#0F766E]/12 text-[#0F524C]',
    dot: 'bg-[#0F766E]',
    ring: 'ring-[#0F766E]',
    label: 'Sage',
  },
  amber: {
    bg: 'bg-[#FAF0D7]',
    accent: 'bg-[#B45309] text-white',
    pill: 'bg-[#B45309]/12 text-[#78350F]',
    dot: 'bg-[#B45309]',
    ring: 'ring-[#B45309]',
    label: 'Ochre',
  },
  sky: {
    bg: 'bg-[#E4EEF5]',
    accent: 'bg-[#0369A1] text-white',
    pill: 'bg-[#0369A1]/12 text-[#075985]',
    dot: 'bg-[#0369A1]',
    ring: 'ring-[#0369A1]',
    label: 'Steel Blue',
  },
  lilac: {
    bg: 'bg-[#ECECE7]',
    accent: 'bg-[#3F3F46] text-white',
    pill: 'bg-[#3F3F46]/12 text-[#27272A]',
    dot: 'bg-[#3F3F46]',
    ring: 'ring-[#3F3F46]',
    label: 'Charcoal',
  },
};

export const BENTO_COLOR_KEYS = Object.keys(BENTO_PALETTE);

export function getBentoTheme(key) {
  return BENTO_PALETTE[key] || BENTO_PALETTE.coral;
}

export function formatTime(seconds) {
  const s = Math.max(0, Math.floor(Number(seconds) || 0));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function formatSourceLabel(source, isPreview) {
  if (source === 'jiosaavn') return 'Full Track';
  if (source === 'curated') return 'Local Track';
  return isPreview ? 'Preview' : 'Stream';
}
