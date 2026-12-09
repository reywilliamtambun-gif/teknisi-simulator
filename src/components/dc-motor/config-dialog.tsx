'use client'

import { useState } from 'react'
import { Database } from 'lucide-react'
import { type FirebaseConfig } from '@/lib/firebase-client'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const EMPTY_CONFIG: FirebaseConfig = {
  apiKey: '',
  authDomain: '',
  databaseURL: '',
  projectId: '',
  storageBucket: '',
  messagingSenderId: '',
  appId: '',
}

interface ConfigDialogProps {
  config: FirebaseConfig | null
  trigger: React.ReactNode
  onSave: (cfg: FirebaseConfig) => void
  onDisconnect: () => void
}

export function ConfigDialog({
  config,
  trigger,
  onSave,
  onDisconnect,
}: ConfigDialogProps) {
  const [open, setOpen] = useState(false)

  const handleSave = (cfg: FirebaseConfig) => {
    onSave(cfg)
    setOpen(false)
  }

  const handleDisconnect = () => {
    onDisconnect()
    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="bg-zinc-900 border-zinc-800 text-zinc-100 max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-zinc-100">
            <Database className="h-5 w-5 text-emerald-400" />
            Firebase Configuration
          </DialogTitle>
          <DialogDescription className="text-zinc-400">
            Perbarui Firebase Web App config. Perubahan akan menginisialisasi ulang koneksi Realtime Database.
          </DialogDescription>
        </DialogHeader>

        {/* Re-mount the form whenever the dialog opens so the inputs always
            start from the latest saved config (no setState-in-effect needed). */}
        <ConfigFormBody
          key={open ? 'open' : 'closed'}
          initialConfig={config}
          onCancel={handleDisconnect}
          onSave={handleSave}
        />
      </DialogContent>
    </Dialog>
  )
}

interface ConfigFormBodyProps {
  initialConfig: FirebaseConfig | null
  onCancel: () => void
  onSave: (cfg: FirebaseConfig) => void
}

function ConfigFormBody({ initialConfig, onCancel, onSave }: ConfigFormBodyProps) {
  const [form, setForm] = useState<FirebaseConfig>(
    initialConfig ?? EMPTY_CONFIG
  )

  const update = (key: keyof FirebaseConfig, value: string) =>
    setForm((f) => ({ ...f, [key]: value }))

  const requiredOk = Boolean(
    form.apiKey.trim() &&
      form.databaseURL.trim() &&
      form.projectId.trim()
  )

  const handleSave = () => {
    if (!requiredOk) return
    onSave(form)
  }

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-2 max-h-[60vh] overflow-y-auto pr-1">
        <Field
          label="apiKey"
          required
          value={form.apiKey}
          onChange={(v) => update('apiKey', v)}
          placeholder="AIzaSy..."
        />
        <Field
          label="authDomain"
          value={form.authDomain}
          onChange={(v) => update('authDomain', v)}
          placeholder="xxx.firebaseapp.com"
        />
        <Field
          label="databaseURL"
          required
          value={form.databaseURL}
          onChange={(v) => update('databaseURL', v)}
          placeholder="https://..."
        />
        <Field
          label="projectId"
          required
          value={form.projectId}
          onChange={(v) => update('projectId', v)}
          placeholder="project-id"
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

      <DialogFooter className="gap-2 sm:gap-2">
        <Button
          variant="outline"
          onClick={onCancel}
          className="border-zinc-700 bg-transparent text-zinc-300 hover:bg-zinc-800 hover:text-zinc-100"
        >
          Disconnect
        </Button>
        <Button
          onClick={handleSave}
          disabled={!requiredOk}
          className="bg-emerald-500 text-zinc-950 hover:bg-emerald-400 disabled:opacity-40"
        >
          Save &amp; Reconnect
        </Button>
      </DialogFooter>
    </>
  )
}

interface FieldProps {
  label: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
  required?: boolean
}

function Field({ label, value, onChange, placeholder, required }: FieldProps) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs uppercase tracking-wide text-zinc-400">
        {label}
        {required && <span className="text-emerald-400 ml-1">*</span>}
      </Label>
      <Input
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
