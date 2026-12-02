/**
 * useLocalState - useState that persists to localStorage (safe if storage is blocked).
 * All components using the same key stay in sync, so changing the theme in Settings
 * updates the app shell immediately.
 */
import { useState, useCallback, useEffect } from 'react';

const EVENT = 'localstate-change';

function read(key, initial) {
  try {
    const raw = localStorage.getItem(key);
    return raw == null ? initial : JSON.parse(raw);
  } catch {
    return initial;
  }
}

export function useLocalState(key, initial) {
  const [value, setValue] = useState(() => read(key, initial));

  // Re-read when any other component (or tab) changes this key.
  useEffect(() => {
    const onChange = (e) => {
      if (!e.detail || e.detail.key === key) setValue(read(key, initial));
    };
    const onStorage = (e) => e.key === key && setValue(read(key, initial));
    window.addEventListener(EVENT, onChange);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(EVENT, onChange);
      window.removeEventListener('storage', onStorage);
    };
  }, [key]);

  const set = useCallback(
    (next) => {
      const v = typeof next === 'function' ? next(read(key, initial)) : next;
      try {
        localStorage.setItem(key, JSON.stringify(v));
      } catch {
        /* storage blocked: keep in memory only */
      }
      setValue(v);
      window.dispatchEvent(new CustomEvent(EVENT, { detail: { key } }));
    },
    [key],
  );
  return [value, set];
}
