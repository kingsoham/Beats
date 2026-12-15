export const BENTO_PALETTE = {
  coral: {
    bg: 'bg-[#FFE4DC]',
    accent: 'bg-[#FF6B4A] text-white',
    pill: 'bg-[#FF6B4A]/15 text-[#C83E20]',
    dot: 'bg-[#FF6B4A]',
    ring: 'ring-[#FF6B4A]',
    label: 'Coral Punch',
  },
  mint: {
    bg: 'bg-[#DCF8EA]',
    accent: 'bg-[#10B981] text-white',
    pill: 'bg-[#10B981]/15 text-[#047857]',
    dot: 'bg-[#10B981]',
    ring: 'ring-[#10B981]',
    label: 'Mint Fizz',
  },
  amber: {
    bg: 'bg-[#FFF2C6]',
    accent: 'bg-[#F59E0B] text-white',
    pill: 'bg-[#F59E0B]/20 text-[#B45309]',
    dot: 'bg-[#F59E0B]',
    ring: 'ring-[#F59E0B]',
    label: 'Buttercream',
  },
  sky: {
    bg: 'bg-[#DFF1FF]',
    accent: 'bg-[#0EA5E9] text-white',
    pill: 'bg-[#0EA5E9]/15 text-[#0369A1]',
    dot: 'bg-[#0EA5E9]',
    ring: 'ring-[#0EA5E9]',
    label: 'Sky Pop',
  },
  lilac: {
    bg: 'bg-[#F1E6FF]',
    accent: 'bg-[#8B5CF6] text-white',
    pill: 'bg-[#8B5CF6]/15 text-[#6D28D9]',
    dot: 'bg-[#8B5CF6]',
    ring: 'ring-[#8B5CF6]',
    label: 'Lilac Haze',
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
  if (source === 'youtube') return 'Full · YouTube';
  if (source === 'audius') return 'Full · Audius';
  if (source === 'jamendo') return 'Full · Jamendo';
  if (source === 'deezer') return '30s · Deezer';
  if (source === 'itunes') return '30s · Preview';
  return isPreview ? '30s Preview' : 'Open Stream';
}
