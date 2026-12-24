import { apiRequest } from '../api/client';

const GUEST_STORAGE_KEY = 'bentobeats_recent_searches';

function readGuestHistory() {
  try {
    const raw = localStorage.getItem(GUEST_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeGuestHistory(items) {
  try {
    localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(items.slice(0, 10)));
  } catch {
    // ignore storage errors
  }
}

export async function fetchSearchHistory(isAuthenticated) {
  if (!isAuthenticated) {
    return readGuestHistory();
  }
  try {
    const res = await apiRequest('/api/search-history');
    return Array.isArray(res?.items) ? res.items : [];
  } catch {
    return [];
  }
}

export async function saveSearchQuery(query, isAuthenticated) {
  const clean = String(query || '').replace(/\s+/g, ' ').trim().slice(0, 80);
  if (!clean) return;

  if (!isAuthenticated) {
    const current = readGuestHistory().filter(
      (item) => item.query.toLowerCase() !== clean.toLowerCase()
    );
    writeGuestHistory([
      { _id: `local-${Date.now()}`, query: clean, searchedAt: new Date().toISOString() },
      ...current,
    ]);
    return;
  }

  try {
    await apiRequest('/api/search-history', {
      method: 'POST',
      body: JSON.stringify({ query: clean }),
    });
  } catch {
    // non-fatal
  }
}

export async function removeSearchHistoryItem(id, isAuthenticated) {
  if (!isAuthenticated) {
    const next = readGuestHistory().filter((item) => item._id !== id);
    writeGuestHistory(next);
    return next;
  }
  await apiRequest(`/api/search-history/${encodeURIComponent(id)}`, { method: 'DELETE' });
  return fetchSearchHistory(true);
}

export async function clearAllSearchHistory(isAuthenticated) {
  if (!isAuthenticated) {
    writeGuestHistory([]);
    return [];
  }
  await apiRequest('/api/search-history', { method: 'DELETE' });
  return [];
}
