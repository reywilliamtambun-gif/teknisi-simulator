'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  CONTROL_PATH,
  FIREBASE_CONFIG_STORAGE_KEY,
  type FirebaseConfig,
  type MotorControl,
  type MotorTelemetry,
  getFirebaseApp,
  isConfigValid,
  resetFirebaseApp,
  updateMotorControl,
} from '@/lib/firebase-client'

/** Rolling buffer length kept small so the browser stays light. */
const HISTORY_MAX = 60
/** How long without a telemetry change before we consider the feed stale. */
const STALE_AFTER_MS = 8000

export interface ChartPoint {
  t: number
  label: string
  rpm: number
  setpoint: number
  pwm: number
  current: number
  error: number
}

export type FirebaseConnState = 'connecting' | 'connected' | 'disconnected' | 'error'
export type TelemetryFeedState = 'no-data' | 'receiving' | 'stale'

export interface UseMotorControlResult {
  config: FirebaseConfig | null
  configReady: boolean
  /** False during the first client render, true after the stored-config
   *  hydration effect has run. Use this to defer rendering config-dependent
   *  UI until after hydration and avoid SSR/client mismatches. */
  hydrated: boolean
  firebaseState: FirebaseConnState
  firebaseError: string | null
  telemetryFeed: TelemetryFeedState
  lastTelemetryAt: number | null
  control: MotorControl | null
  telemetry: MotorTelemetry | null
  history: ChartPoint[]
  /** True once at least one telemetry snapshot has been received from Firebase. */
  hasTelemetry: boolean
  /** True once the control node has been read at least once. */
  hasControl: boolean
  saveConfig: (cfg: FirebaseConfig) => void
  clearConfig: () => void
  applyControl: (partial: Partial<MotorControl>) => Promise<void>
}

function loadStoredConfig(): FirebaseConfig | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(FIREBASE_CONFIG_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as FirebaseConfig
    return isConfigValid(parsed) ? parsed : null
  } catch {
    return null
  }
}

function formatLabel(d: Date): string {
  const pad = (n: number) => n.toString().padStart(2, '0')
  return `${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

export function useMotorControl(): UseMotorControlResult {
  // Start with null config on both server and client to avoid hydration
  // mismatches. The stored config (if any) is loaded in an effect after mount.
  const [config, setConfig] = useState<FirebaseConfig | null>(null)
  const [hydrated, setHydrated] = useState(false)
  const [firebaseState, setFirebaseState] = useState<FirebaseConnState>('connecting')
  const [firebaseError, setFirebaseError] = useState<string | null>(null)
  const [telemetryFeed, setTelemetryFeed] = useState<TelemetryFeedState>('no-data')
  const [lastTelemetryAt, setLastTelemetryAt] = useState<number | null>(null)
  const [control, setControl] = useState<MotorControl | null>(null)
  const [telemetry, setTelemetry] = useState<MotorTelemetry | null>(null)
  const [hasControl, setHasControl] = useState(false)
  const [hasTelemetry, setHasTelemetry] = useState(false)
  const [history, setHistory] = useState<ChartPoint[]>([])

  const historyRef = useRef<ChartPoint[]>([])
  const lastTelemetryJsonRef = useRef<string>('')
  const unsubscribersRef = useRef<Array<() => void>>([])
  const staleTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  // Mirror the latest control snapshot so the telemetry listener (which only
  // re-subscribes when `config` changes) always reads the current setpoint
  // without needing `control` in its dependency array.
  const controlRef = useRef<MotorControl | null>(null)
  useEffect(() => {
    controlRef.current = control
  }, [control])
  // Mirror of lastTelemetryAt so the stale-checker interval can read it
  // without calling setState inside another setState updater.
  const lastTelemetryAtRef = useRef<number | null>(null)
  useEffect(() => {
    lastTelemetryAtRef.current = lastTelemetryAt
  }, [lastTelemetryAt])

  // Hydration: load any stored Firebase config AFTER mount so the first
  // client render matches the server render (both see config === null).
  useEffect(() => {
    const stored = loadStoredConfig()
    if (stored) {
      setConfig(stored)
    } else {
      // No stored config -> not connecting to anything.
      setFirebaseState('disconnected')
    }
    setHydrated(true)
  }, [])

  // Persist config whenever it changes.
  const saveConfig = useCallback((cfg: FirebaseConfig) => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(
        FIREBASE_CONFIG_STORAGE_KEY,
        JSON.stringify(cfg)
      )
    }
    setFirebaseError(null)
    setFirebaseState('connecting')
    setConfig(cfg)
  }, [])

  const clearConfig = useCallback(async () => {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(FIREBASE_CONFIG_STORAGE_KEY)
    }
    unsubscribersRef.current.forEach((fn) => {
      try {
        fn()
      } catch {
        /* ignore */
      }
    })
    unsubscribersRef.current = []
    await resetFirebaseApp()
    setConfig(null)
    setControl(null)
    setTelemetry(null)
    setHasControl(false)
    setHasTelemetry(false)
    setHistory([])
    historyRef.current = []
    lastTelemetryJsonRef.current = ''
    setFirebaseState('disconnected')
    setFirebaseError(null)
    setTelemetryFeed('no-data')
    setLastTelemetryAt(null)
  }, [])

  // Stale feed checker.
  useEffect(() => {
    if (!config) return
    const checkStale = () => {
      const prev = lastTelemetryAtRef.current
      if (prev === null) {
        setTelemetryFeed('no-data')
      } else if (Date.now() - prev > STALE_AFTER_MS) {
        setTelemetryFeed('stale')
      } else {
        setTelemetryFeed('receiving')
      }
    }
    staleTimerRef.current = setInterval(checkStale, 1000)
    return () => {
      if (staleTimerRef.current) {
        clearInterval(staleTimerRef.current)
        staleTimerRef.current = null
      }
    }
  }, [config])

  // Subscribe to Firebase once config is valid.
  useEffect(() => {
    if (!isConfigValid(config)) {
      setFirebaseState('disconnected')
      return
    }

    let cancelled = false
    const localUnsubs: Array<() => void> = []

    void (async () => {
      try {
        const { db } = await getFirebaseApp(config)
        if (cancelled) return

        const { ref, onValue } = await import('firebase/database')

        // 1. Firebase client connection status (.info/connected).
        const connectedRef = ref(db, '.info/connected')
        const unsubConnected = onValue(
          connectedRef,
          (snap) => {
            const connected = snap.val() === true
            setFirebaseState(connected ? 'connected' : 'disconnected')
            if (connected) setFirebaseError(null)
          },
          (err) => {
            setFirebaseState('error')
            setFirebaseError(err.message)
          }
        )
        localUnsubs.push(unsubConnected)

        // 2. Control listener.
        const controlRef = ref(db, CONTROL_PATH)
        const unsubControl = onValue(
          controlRef,
          (snap) => {
            const val = snap.val()
            setHasControl(true)
            if (val && typeof val === 'object') {
              const next: MotorControl = {
                run: Boolean(val.run),
                direction:
                  val.direction === 'reverse' ? 'reverse' : 'forward',
                setpoint: Number(val.setpoint) || 0,
                kp: Number(val.kp) || 0,
                ki: Number(val.ki) || 0,
                kd: Number(val.kd) || 0,
              }
              setControl(next)
            } else {
              // Control node missing — keep null so UI can still send updates.
              setControl(null)
            }
          },
          (err) => {
            setFirebaseState('error')
            setFirebaseError(`Control read error: ${err.message}`)
          }
        )
        localUnsubs.push(unsubControl)

        // 3. Telemetry listener.
        const telemetryRef = ref(db, '/MOTOR/motor/telemetry')
        const unsubTelemetry = onValue(
          telemetryRef,
          (snap) => {
            const val = snap.val()
            if (val && typeof val === 'object') {
              const next: MotorTelemetry = {
                current: Number(val.current) || 0,
                pwm: Number(val.pwm) || 0,
                rpm: Number(val.rpm) || 0,
                running: Boolean(val.running),
              }
              const json = JSON.stringify(next)
              // Only push a new history point when the telemetry payload
              // actually changes, to avoid flooding the chart with duplicates.
              if (json !== lastTelemetryJsonRef.current) {
                lastTelemetryJsonRef.current = json
                const now = Date.now()
                setLastTelemetryAt(now)
                setTelemetryFeed('receiving')
                setHasTelemetry(true)

                const setpoint = controlRef.current?.setpoint ?? 0
                const point: ChartPoint = {
                  t: now,
                  label: formatLabel(new Date(now)),
                  rpm: next.rpm,
                  setpoint,
                  pwm: next.pwm,
                  current: next.current,
                  error: setpoint - next.rpm,
                }
                const arr = [...historyRef.current, point]
                if (arr.length > HISTORY_MAX) arr.shift()
                historyRef.current = arr
                setHistory(arr)
              }
              setTelemetry(next)
            } else {
              // Telemetry node missing — do not fabricate data.
              setTelemetry(null)
              setHasTelemetry(false)
              setTelemetryFeed('no-data')
            }
          },
          (err) => {
            setFirebaseState('error')
            setFirebaseError(`Telemetry read error: ${err.message}`)
          }
        )
        localUnsubs.push(unsubTelemetry)

        if (cancelled) {
          localUnsubs.forEach((fn) => {
            try {
              fn()
            } catch {
              /* ignore */
            }
          })
        } else {
          unsubscribersRef.current = localUnsubs
        }
      } catch (e) {
        setFirebaseState('error')
        setFirebaseError(
          e instanceof Error ? e.message : 'Failed to initialise Firebase'
        )
      }
    })()

    return () => {
      cancelled = true
      localUnsubs.forEach((fn) => {
        try {
          fn()
        } catch {
          /* ignore */
        }
      })
      unsubscribersRef.current = unsubscribersRef.current.filter(
        (fn) => !localUnsubs.includes(fn)
      )
    }
  }, [config])

  const applyControl = useCallback(
    async (partial: Partial<MotorControl>) => {
      if (!isConfigValid(config)) {
        throw new Error('Firebase belum dikonfigurasi')
      }
      const { db } = await getFirebaseApp(config)
      await updateMotorControl(db, partial)
    },
    [config]
  )

  return {
    config,
    configReady: isConfigValid(config),
    hydrated,
    firebaseState,
    firebaseError,
    telemetryFeed,
    lastTelemetryAt,
    control,
    telemetry,
    history,
    hasTelemetry,
    hasControl,
    saveConfig,
    clearConfig,
    applyControl,
  }
}
