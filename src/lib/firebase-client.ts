'use client'

import type { FirebaseApp } from 'firebase/app'
import type { Database } from 'firebase/database'

/**
 * Firebase Web App configuration.
 * The user provides their own config from the Firebase console.
 */
export interface FirebaseConfig {
  apiKey: string
  authDomain: string
  databaseURL: string
  projectId: string
  storageBucket?: string
  messagingSenderId?: string
  appId?: string
}

/**
 * Motor control data structure at /MOTOR/motor/control
 * Matches the structure the ESP32 reads. Do NOT change field names.
 */
export interface MotorControl {
  run: boolean
  direction: 'forward' | 'reverse'
  setpoint: number
  kp: number
  ki: number
  kd: number
}

/**
 * Motor telemetry data structure at /MOTOR/motor/telemetry
 * Sent by the ESP32.
 */
export interface MotorTelemetry {
  current: number
  pwm: number
  rpm: number
  running: boolean
}

/** Database paths - must match the ESP32 firmware. Do not change. */
export const CONTROL_PATH = '/MOTOR/motor/control'
export const TELEMETRY_PATH = '/MOTOR/motor/telemetry'

/**
 * Default config prefilled with the project the user provided.
 * The apiKey / authDomain / appId etc. still need to be entered by the user
 * because those values are only available in their own Firebase console.
 */
export const DEFAULT_PARTIAL_CONFIG: Partial<FirebaseConfig> = {
  projectId: 'dc-control-56309',
  databaseURL: 'https://dc-control-56309-default-rtdb.asia-southeast1.firebasedatabase.app',
  authDomain: 'dc-control-56309.firebaseapp.com',
}

/** localStorage key for persisting the user's Firebase config. */
export const FIREBASE_CONFIG_STORAGE_KEY = 'dc-motor-firebase-config'

/** Validate that a config has the minimum fields required for RTDB (NoAuth). */
export function isConfigValid(config: FirebaseConfig | null | undefined): config is FirebaseConfig {
  if (!config) return false
  return Boolean(
    config.apiKey?.trim() &&
      config.databaseURL?.trim() &&
      config.projectId?.trim()
  )
}

let cachedApp: FirebaseApp | null = null
let cachedDb: Database | null = null
let cachedConfigKey: string | null = null

/**
 * Initialise (or re-initialise) the Firebase app + Realtime Database.
 * Returns a singleton keyed by the serialized config so switching configs works.
 */
export async function getFirebaseApp(config: FirebaseConfig): Promise<{
  app: FirebaseApp
  db: Database
}> {
  const { initializeApp, getApps, deleteApp } = await import('firebase/app')
  const { getDatabase } = await import('firebase/database')

  const key = JSON.stringify(config)

  // If config changed since last init, tear down previous app.
  if (cachedConfigKey !== key) {
    if (cachedApp) {
      try {
        await deleteApp(cachedApp)
      } catch {
        /* ignore */
      }
    }
    cachedApp = null
    cachedDb = null
    cachedConfigKey = key
  }

  if (!cachedApp) {
    // Clean up any existing apps with the same name to avoid duplicate-app errors.
    const name = 'dc-motor-app'
    for (const existing of getApps()) {
      if (existing.name === name) {
        try {
          await deleteApp(existing)
        } catch {
          /* ignore */
        }
      }
    }
    cachedApp = initializeApp(config, name)
    cachedDb = getDatabase(cachedApp)
  }

  return { app: cachedApp, db: cachedDb as Database }
}

/** Reset the cached Firebase instance (used when config is cleared). */
export async function resetFirebaseApp() {
  if (cachedApp) {
    const { deleteApp } = await import('firebase/app')
    try {
      await deleteApp(cachedApp)
    } catch {
      /* ignore */
    }
  }
  cachedApp = null
  cachedDb = null
  cachedConfigKey = null
}

/**
 * Apply a partial update to /MOTOR/motor/control.
 * Uses Firebase `update()` so only the provided fields are written and the
 * rest of the control node (including run / direction) is left untouched.
 */
export async function updateMotorControl(
  db: Database,
  partial: Partial<MotorControl>
): Promise<void> {
  const { ref, update } = await import('firebase/database')
  const controlRef = ref(db, CONTROL_PATH)
  // Strip undefined values so they are not written as null.
  const cleaned: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(partial)) {
    if (v !== undefined) cleaned[k] = v
  }
  await update(controlRef, cleaned)
}
