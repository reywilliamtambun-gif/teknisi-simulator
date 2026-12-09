'use client'

import { useCallback, useSyncExternalStore } from 'react'
import { DEFAULT_PROGRESS, type Progress } from '@/lib/teknisi-data'

const STORAGE_KEY = 'teknisi-progress'
const EVENT = 'teknisi-progress-change'

// ---- internal store (module-level singleton) ----
let cache: Progress | null = null

// Stable server snapshot (must be a cached reference, not a fresh object per
// call, otherwise useSyncExternalStore loops).
const SERVER_SNAPSHOT: Progress = {
  ...DEFAULT_PROGRESS,
  stars: {},
}

function readRaw(): Progress {
  if (typeof window === 'undefined') return { ...SERVER_SNAPSHOT }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return { ...DEFAULT_PROGRESS, stars: {} }
    const parsed = JSON.parse(raw) as Partial<Progress>
    const merged: Progress = { ...DEFAULT_PROGRESS, ...parsed }
    if (merged.stars['4']) {
      merged.unlocked = Math.max(merged.unlocked, 5)
    }
    return merged
  } catch {
    return { ...DEFAULT_PROGRESS, stars: {} }
  }
}

function getSnapshot(): Progress {
  if (typeof window === 'undefined') return SERVER_SNAPSHOT
  if (!cache) cache = readRaw()
  return cache
}

function getServerSnapshot(): Progress {
  return SERVER_SNAPSHOT
}

function subscribe(cb: () => void): () => void {
  if (typeof window === 'undefined') return () => {}
  window.addEventListener(EVENT, cb)
  window.addEventListener('storage', onStorage)
  return () => {
    window.removeEventListener(EVENT, cb)
    window.removeEventListener('storage', onStorage)
  }
}

function onStorage(e: StorageEvent) {
  if (e.key === STORAGE_KEY) {
    cache = null
    window.dispatchEvent(new Event(EVENT))
  }
}

function write(next: Progress) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    /* ignore quota errors */
  }
  cache = { ...next }
  window.dispatchEvent(new Event(EVENT))
}

/**
 * Progress state backed by localStorage (replaces progress.json from the
 * original Python app). Uses useSyncExternalStore for SSR-safe hydration:
 * the server renders the default snapshot, the client swaps in the stored
 * progress after hydration without causing a mismatch error.
 */
export function useProgress() {
  const progress = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)

  const update = useCallback((patch: Partial<Progress>) => {
    write({ ...getSnapshot(), ...patch })
  }, [])

  const reset = useCallback(() => {
    write({ ...DEFAULT_PROGRESS, stars: {} })
  }, [])

  return { progress, update, reset }
}
