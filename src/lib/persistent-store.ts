'use client';

import { useSyncExternalStore } from 'react';

/**
 * A tiny localStorage-backed store for device-local preferences (selected
 * bike, wishlist, recently viewed, checkout choices). It renders the
 * fallback on the server and during hydration, then the stored value, so
 * server and client HTML always match. Tabs stay in sync via `storage` events.
 */
export interface PersistentStore<T> {
  get(): T;
  set(next: T | ((current: T) => T)): void;
  reset(): void;
  subscribe(listener: () => void): () => void;
  readonly fallback: T;
}

export function createPersistentStore<T>(key: string, fallback: T, validate: (value: unknown) => T | null): PersistentStore<T> {
  const listeners = new Set<() => void>();
  let cache: { raw: string | null; value: T } | null = null;

  const read = (): T => {
    if (typeof window === 'undefined') return fallback;
    let raw: string | null = null;
    try {
      raw = window.localStorage.getItem(key);
    } catch {
      return fallback;
    }
    if (cache && cache.raw === raw) return cache.value;
    let value = fallback;
    if (raw !== null) {
      try {
        value = validate(JSON.parse(raw)) ?? fallback;
      } catch {
        value = fallback;
      }
    }
    cache = { raw, value };
    return value;
  };

  const emit = () => listeners.forEach((listener) => listener());

  const write = (value: T) => {
    try {
      const raw = JSON.stringify(value);
      window.localStorage.setItem(key, raw);
      cache = { raw, value };
    } catch {
      // Storage full or blocked (private mode): keep the value for this page only.
      cache = { raw: null, value };
    }
    emit();
  };

  return {
    fallback,
    get: read,
    set(next) {
      const value = typeof next === 'function' ? (next as (current: T) => T)(read()) : next;
      write(value);
    },
    reset() {
      try {
        window.localStorage.removeItem(key);
      } catch {
        // ignore
      }
      cache = null;
      emit();
    },
    subscribe(listener) {
      listeners.add(listener);
      const onStorage = (event: StorageEvent) => {
        if (event.key === key || event.key === null) {
          cache = null;
          listener();
        }
      };
      window.addEventListener('storage', onStorage);
      return () => {
        listeners.delete(listener);
        window.removeEventListener('storage', onStorage);
      };
    },
  };
}

export function useStore<T>(store: PersistentStore<T>): T {
  return useSyncExternalStore(store.subscribe, store.get, () => store.fallback);
}

/** Type guard helpers for validating parsed JSON. */
export const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
