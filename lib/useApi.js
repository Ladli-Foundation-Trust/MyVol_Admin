'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './api';

// Loads `path` with `params` and reloads when either changes. `reload()` refetches
// (after an action). Older answers that arrive late are dropped.
export function useApi(path, params) {
  const key = path ? `${path}?${JSON.stringify(params ?? {})}` : null;
  const [state, setState] = useState({ data: null, error: null, loading: Boolean(path) });
  const seq = useRef(0);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!key) return;
    const id = ++seq.current;
    setState((s) => ({ ...s, loading: true, error: null }));
    api
      .get(path, params)
      .then((data) => id === seq.current && setState({ data, error: null, loading: false }))
      .catch((error) => id === seq.current && setState((s) => ({ data: s.data, error, loading: false })));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, tick]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { ...state, reload };
}

// Keeps a value in the URL query (?page=2&q=meera) so filters survive reloads and
// links can be shared with other staff.
export function useQueryState(defaults) {
  const read = () => {
    if (typeof window === 'undefined') return defaults;
    const sp = new URLSearchParams(window.location.search);
    const out = { ...defaults };
    for (const k of Object.keys(defaults)) if (sp.has(k)) out[k] = sp.get(k);
    return out;
  };
  const [state, setState] = useState(defaults);
  useEffect(() => {
    setState(read());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const update = useCallback(
    (patch) => {
      setState((prev) => {
        const next = { ...prev, ...patch };
        if (!('page' in patch) && 'page' in defaults) next.page = defaults.page;
        const sp = new URLSearchParams();
        for (const [k, v] of Object.entries(next)) if (v !== '' && v !== undefined && v !== null && String(v) !== String(defaults[k])) sp.set(k, v);
        const s = sp.toString();
        window.history.replaceState(null, '', s ? `?${s}` : window.location.pathname);
        return next;
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  // The top-bar search sends its text here when you're already on the page it searches
  // (a router.push to the same page wouldn't remount it, so the URL alone isn't enough).
  useEffect(() => {
    const onQuery = (e) => {
      if (e.detail?.path !== window.location.pathname) return;
      const patch = {};
      for (const [k, v] of Object.entries(e.detail.params || {})) if (k in defaults) patch[k] = v;
      if (Object.keys(patch).length) update(patch);
    };
    const onPop = () => setState(read());
    window.addEventListener('myvol:query', onQuery);
    window.addEventListener('popstate', onPop);
    return () => {
      window.removeEventListener('myvol:query', onQuery);
      window.removeEventListener('popstate', onPop);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [update]);
  return [state, update];
}

export function useDebounced(value, ms = 350) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}
