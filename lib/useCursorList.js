'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './api';

// For the API's cursor lists (review queue, reports, ripple, audit log): first page,
// then "Load more". `remove(id)` drops a handled item without reloading.
export function useCursorList(path, params, key) {
  const [items, setItems] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const seq = useRef(0);
  const deps = JSON.stringify(params);

  const load = useCallback(
    async (after) => {
      const id = ++seq.current;
      setLoading(true);
      setError(null);
      try {
        const data = await api.get(path, { ...params, ...(after && { cursor: after }) });
        if (id !== seq.current) return;
        const list = data[key] ?? [];
        setItems((prev) => (after ? [...prev, ...list] : list));
        setCursor(data.nextCursor ?? null);
      } catch (e) {
        if (id === seq.current) setError(e);
      } finally {
        if (id === seq.current) setLoading(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [path, deps, key],
  );

  useEffect(() => {
    load(null);
  }, [load]);

  return {
    items,
    loading,
    error,
    hasMore: Boolean(cursor),
    loadMore: () => load(cursor),
    reload: () => load(null),
    remove: (id) => setItems((prev) => prev.filter((x) => x.id !== id)),
  };
}
