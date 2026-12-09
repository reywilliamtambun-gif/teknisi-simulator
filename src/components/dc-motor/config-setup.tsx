'use client'

import { useState } from 'react'
import { Cpu, Database, ExternalLink, KeyRound, Zap } from 'lucide-react'
import {
  DEFAULT_PARTIAL_CONFIG,
  type FirebaseConfig,
} from '@/lib/firebase-client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'

interface ConfigSetupProps {
  initial?: Partial<FirebaseConfig> | null
  onSave: (cfg: FirebaseConfig) => void
}

const EMPTY: FirebaseConfig = {
  apiKey: '',
  authDomain: '',
  databaseURL: '',
  projectId: '',
  storageBucket: '',
  messagingSenderId: '',
  appId: '',
}

export function ConfigSetup({ initial, onSave }: ConfigSetupProps) {
  const [form, setForm] = useState<FirebaseConfig>(() => ({
    ...EMPTY,
    ...DEFAULT_PARTIAL_CONFIG,
    ...initial,
  }))

  const update = (key: keyof FirebaseConfig, value: string) =>
    setForm((f) => ({ ...f, [key]: value }))

  const requiredOk =
    form.apiKey.trim() &&
    form.databaseURL.trim() &&
    form.projectId.trim()

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!requiredOk) return
    onSave(form)
  }

  return (
    <div className="min-h-screen flex flex-col bg-zinc-950 text-zinc-100">
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-2xl space-y-6">
          <div className="text-center space-y-3">
            <div className="inline-flex items-center justify-center h-14 w-14 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
              <Cpu className="h-7 w-7 text-emerald-400" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                DC Motor Control System
              </h1>
              <p className="text-sm text-zinc-400 mt-1">
                Dashboard monitoring industri berbasis Firebase Realtime Database &amp; ESP32 PID
              </p>
            </div>
          </div>

          <Card className="bg-zinc-900/80 border-zinc-800">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-zinc-100">
                <Database className="h-5 w-5 text-emerald-400" />
                Firebase Web Configuration
              </CardTitle>
              <CardDescription className="text-zinc-400">
                Masukkan Firebase Web App config dari Firebase Console Anda. Data disimpan lokal di browser (localStorage).
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field
                    icon={<KeyRound className="h-4 w-4 text-amber-400" />}
                    label="apiKey"
                    required
                    value={form.apiKey}
                    onChange={(v) => update('apiKey', v)}
                    placeholder="AIzaSy..."
                  />
                  <Field
                    label="authDomain"
                    required
                    value={form.authDomain}
                    onChange={(v) => update('authDomain', v)}
                    placeholder="xxx.firebaseapp.com"
                  />
                  <Field
                    icon={<Database className="h-4 w-4 text-emerald-400" />}
                    label="databaseURL"
                    required
                    value={form.databaseURL}
                    onChange={(v) => update('databaseURL', v)}
                    placeholder="https://xxx-default-rtdb.asia-southeast1.firebasedatabase.app"
                  />
                  <Field
                    label="projectId"
                    required
                    value={form.projectId}
                    onChange={(v) => update('projectId', v)}
                    placeholder="dc-control-56309"
                  />
                  <Field
                    label="storageBucket"
                    value={form.storageBucket ?? ''}
                    onChange={(v) => update('storageBucket', v)}
                    placeholder="xxx.appspot.com"
                  />
                  <Field
                    label="messagingSenderId"
                    value={form.messagingSenderId ?? ''}
                    onChange={(v) => update('messagingSenderId', v)}
                    placeholder="1234567890"
                  />
                  <div className="sm:col-span-2">
                    <Field
                      label="appId"
                      value={form.appId ?? ''}
                      onChange={(v) => update('appId', v)}
                      placeholder="1:123:web:abcdef"
                    />
                  </div>
                </div>

                <Alert className="bg-zinc-950/60 border-zinc-800">
                  <Zap className="h-4 w-4 text-emerald-400" />
                  <AlertTitle className="text-zinc-200">Database paths (fixed)</AlertTitle>
                  <AlertDescription className="text-zinc-400 font-mono text-xs space-y-1">
                    <div>Kontrol &rarr; /MOTOR/motor/control</div>
                    <div>Telemetri &rarr; /MOTOR/motor/telemetry</div>
                  </AlertDescription>
                </Alert>

                <div className="flex flex-col sm:flex-row gap-3 pt-1">
                  <Button
                    type="submit"
                    disabled={!requiredOk}
                    className="flex-1 bg-emerald-500 text-zinc-950 hover:bg-emerald-400 disabled:opacity-40"
                  >
                    Connect &amp; Launch Dashboard
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="sm:flex-none border-zinc-700 bg-transparent text-zinc-300 hover:bg-zinc-800"
                    onClick={() =>
                      window.open(
                        'https://console.firebase.google.com/project/_/settings/general/',
                        '_blank'
                      )
                    }
                  >
                    <ExternalLink className="h-4 w-4 mr-2" />
                    Buka Firebase Console
                  </Button>
                </div>

                {!requiredOk && (
                  <p className="text-xs text-amber-400/90">
                    Field apiKey, databaseURL, dan projectId wajib diisi untuk koneksi Realtime Database.
                  </p>
                )}
              </form>
            </CardContent>
          </Card>

          <p className="text-center text-xs text-zinc-500 px-4">
            Tip: di Firebase Console buka <span className="text-zinc-300">Project Settings &rarr; General &rarr; Your apps &rarr; Web App</span>, salin <span className="text-zinc-300">firebaseConfig</span> dan tempelkan ke field di atas. Pastikan Realtime Database rules mengizinkan akses untuk NoAuth.
          </p>
        </div>
      </main>
      <footer className="border-t border-zinc-900 bg-zinc-950 py-4 text-center text-xs text-zinc-500">
        DC Motor Control Dashboard &middot; Firebase Realtime Database &middot; ESP32 PID
      </footer>
    </div>
  )
}

interface FieldProps {
  label: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
  required?: boolean
  icon?: React.ReactNode
}

function Field({ label, value, onChange, placeholder, required, icon }: FieldProps) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={label} className="text-xs uppercase tracking-wide text-zinc-400 flex items-center gap-1.5">
        {icon}
        {label}
        {required && <span className="text-emerald-400">*</span>}
      </Label>
      <Input
        id={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="bg-zinc-950 border-zinc-800 text-zinc-100 placeholder:text-zinc-600 font-mono text-sm"
        autoComplete="off"
        spellCheck={false}
      />
    </div>
  )
}
