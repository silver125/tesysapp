/** Remove caches locais (produtos offline, leads, onboarding, etc.). */
export function clearLocalTessyData(keepFavorites = false) {
  if (typeof window === 'undefined') return;
  try {
    for (const key of Object.keys(localStorage)) {
      if (keepFavorites && key.startsWith('tessy-library-v1-')) {
        try {
          const { favorites } = JSON.parse(localStorage.getItem(key) || '{}');
          if (Array.isArray(favorites)) {
            localStorage.setItem(key, JSON.stringify({ favorites, recent: [] }));
            continue;
          }
        } catch { /* Remove invalid storage below. */ }
      }
      if (key.startsWith('tessy')) localStorage.removeItem(key);
    }
  } catch {
    /* ignore */
  }
}
