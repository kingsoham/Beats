import { useState } from 'react';
import { X } from 'lucide-react';
import { BENTO_COLOR_KEYS, BENTO_PALETTE } from '../utils/bentoColors';

export default function PlaylistModal({ open, onClose, onSubmit, initial = null }) {
  const [name, setName] = useState(initial?.name || '');
  const [description, setDescription] = useState(initial?.description || '');
  const [accentColor, setAccentColor] = useState(initial?.accentColor || 'mint');
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      await onSubmit({ name: name.trim(), description: description.trim(), accentColor });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl border border-stone-900/12 shadow-2xl overflow-hidden">
        <div className={`${BENTO_PALETTE[accentColor].bg} px-6 py-4 flex items-center justify-between border-b border-stone-900/10`}>
          <h2 className="font-display font-bold text-lg text-stone-900">
            {initial ? 'Edit Playlist' : 'New Bento Playlist'}
          </h2>
          <button type="button" onClick={onClose} className="p-1.5 rounded-full hover:bg-white/60 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-bold text-stone-600 mb-1">Playlist Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Sunday Morning Matcha"
              className="w-full px-3.5 py-2.5 rounded-2xl bg-[#FAF9F5] border border-stone-900/12 text-sm focus:outline-none focus:ring-2 focus:ring-stone-900/20"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-600 mb-1">Description (optional)</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Warm beats for deep focus..."
              className="w-full px-3.5 py-2 rounded-2xl bg-[#FAF9F5] border border-stone-900/12 text-sm focus:outline-none focus:ring-2 focus:ring-stone-900/20 resize-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-600 mb-2">Card Color</label>
            <div className="flex items-center gap-2.5">
              {BENTO_COLOR_KEYS.map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setAccentColor(key)}
                  title={BENTO_PALETTE[key].label}
                  className={`w-8 h-8 rounded-full ${BENTO_PALETTE[key].dot} cursor-pointer transition-transform ${
                    accentColor === key ? 'ring-2 ring-offset-2 ring-stone-900 scale-110' : 'opacity-75 hover:opacity-100'
                  }`}
                />
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 rounded-2xl bg-[#18181B] hover:bg-stone-800 text-white text-sm font-bold cursor-pointer disabled:opacity-50"
          >
            {saving ? 'Saving...' : initial ? 'Save Changes' : 'Create Playlist'}
          </button>
        </form>
      </div>
    </div>
  );
}
