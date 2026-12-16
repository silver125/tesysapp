import { useState } from 'react';

type Data = { favorites: string[]; recent: string[] };
function ids(raw: unknown): string[] {
  return Array.isArray(raw) ? [...new Set(raw.filter((id): id is string => typeof id === 'string'))] : [];
}
function read(key: string): Data {
  try {
    const value = JSON.parse(localStorage.getItem(key) || '{}');
    return { favorites: ids(value.favorites), recent: ids(value.recent).slice(0,20) };
  } catch { return { favorites: [], recent: [] }; }
}

export function useLibrary(userId?: string) {
  const key = 'tessy-library-v1-' + userId;
  const [saved, setSaved] = useState(() => ({ key, data: read(key), error: false }));
  const data = saved.key === key ? saved.data : read(key);
  function save(next: Data) {
    if (!userId) return;
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setSaved({ key, data: next, error: false });
    } catch { setSaved({ key, data: next, error: true }); }
  }
  return {
    ...data, error: saved.key === key && saved.error,
    toggle(id: string) {
      const favorites = data.favorites.includes(id) ? data.favorites.filter(i => i !== id) : [id, ...data.favorites];
      save({ ...data, favorites });
    },
    visit(id: string) {
      save({ ...data, recent: [id, ...data.recent.filter(i => i !== id)].slice(0,20) });
    },
    clear() { save({ ...data, recent: [] }); },
  };
}
