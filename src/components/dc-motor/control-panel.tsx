'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Gauge,
  Loader2,
  Play,
  Sliders,
  Square,
} from 'lucide-react'
import type { MotorControl } from '@/lib/firebase-client'
import { useToast } from '@/hooks/use-toast'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'

interface ControlPanelProps {
  control: MotorControl | null
  hasControl: boolean
  disabled: boolean
  onApply: (partial: Partial<MotorControl>) => Promise<void>
}

export function ControlPanel({
  control,
  hasControl,
  disabled,
  onApply,
}: ControlPanelProps) {
  const { toast } = useToast()
  const [busy, setBusy] = useState<string | null>(null)
  const [setpoint, setSetpoint] = useState('25')
  const [kp, setKp] = useState('1.2')
  const [ki, setKi] = useState('0.8')
  const [kd, setKd] = useState('0.02')
  const [dirty, setDirty] = useState(false)

  // Sync local inputs whenever the control node updates from Firebase,
  // but only overwrite when the user is not actively editing a dirty form.
  useEffect(() => {
    if (!control) return
    if (dirty) return
    setSetpoint(String(control.setpoint))
    setKp(String(control.kp))
    setKi(String(control.ki))
    setKd(String(control.kd))
  }, [control, dirty])

  const markDirty = () => setDirty(true)

  const run = Boolean(control?.run)
  const direction: 'forward' | 'reverse' = control?.direction ?? 'forward'

  const sendCommand = async (
    key: string,
    partial: Partial<MotorControl>,
    okMsg: string
  ) => {
    if (disabled) return
    setBusy(key)
    try {
      await onApply(partial)
      toast({ title: okMsg, description: 'Update berhasil dikirim ke Firebase.' })
    } catch (e) {
      toast({
        title: 'Gagal mengirim perintah',
        description: e instanceof Error ? e.message : String(e),
        variant: 'destructive',
      })
    } finally {
      setBusy(null)
    }
  }

  const handleStart = () =>
    sendCommand('run', { run: true }, 'START — Motor dijalankan')
  const handleStop = () =>
    sendCommand('run', { run: false }, 'STOP — Motor dihentikan')
  const handleForward = () =>
    sendCommand('direction', { direction: 'forward' }, 'FORWARD — Arah maju')
  const handleReverse = () =>
    sendCommand('direction', { direction: 'reverse' }, 'REVERSE — Arah mundur')

  const handleApply = async () => {
    const sp = parseFloat(setpoint)
    const kP = parseFloat(kp)
    const kI = parseFloat(ki)
    const kD = parseFloat(kd)
    if (Number.isNaN(sp) || sp < 0) {
      toast({
        title: 'Setpoint tidak valid',
        description: 'Masukkan angka positif untuk Setpoint RPM.',
        variant: 'destructive',
      })
      return
    }
    for (const [name, val] of [
      ['Kp', kP],
      ['Ki', kI],
      ['Kd', kD],
    ] as const) {
      if (Number.isNaN(val)) {
        toast({
          title: `${name} tidak valid`,
          description: `Masukkan angka untuk ${name}.`,
          variant: 'destructive',
        })
        return
      }
    }
    // Only setpoint / kp / ki / kd are written — run & direction are NOT touched.
    await sendCommand(
      'apply',
      { setpoint: sp, kp: kP, ki: kI, kd: kD },
      'APPLY — Setpoint & PID diterapkan'
    )
    setDirty(false)
  }

  const pidSummary = useMemo(() => {
    const kP = parseFloat(kp)
    const kI = parseFloat(ki)
    const kD = parseFloat(kd)
    if ([kP, kI, kD].some((v) => Number.isNaN(v))) return null
    return { kP, kI, kD }
  }, [kp, ki, kd])

  return (
    <Card className="bg-zinc-900/70 border-zinc-800">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-zinc-100 text-base">
          <Sliders className="h-4 w-4 text-emerald-400" />
          Control Panel
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        {/* Run / Stop */}
        <section className="space-y-2">
          <Label className="text-[11px] uppercase tracking-wide text-zinc-500">
            Motor Run / Stop
          </Label>
          <div className="grid grid-cols-2 gap-3">
            <ControlButton
              active={run}
              disabled={disabled || busy !== null}
              loading={busy === 'run'}
              onClick={handleStart}
              activeClass="bg-emerald-500 text-zinc-950 hover:bg-emerald-400 border-emerald-400"
              idleClass="border-zinc-700 bg-transparent text-emerald-300 hover:bg-emerald-500/10"
              icon={<Play className="h-4 w-4" />}
              label="START"
            />
            <ControlButton
              active={!run}
              disabled={disabled || busy !== null}
              loading={busy === 'run'}
              onClick={handleStop}
              activeClass="bg-red-500 text-zinc-950 hover:bg-red-400 border-red-400"
              idleClass="border-zinc-700 bg-transparent text-red-300 hover:bg-red-500/10"
              icon={<Square className="h-4 w-4" />}
              label="STOP"
            />
          </div>
          <p className="text-[11px] text-zinc-500">
            Mengubah field <code className="text-zinc-400">run</code> saja.
          </p>
        </section>

        {/* Direction */}
        <section className="space-y-2">
          <Label className="text-[11px] uppercase tracking-wide text-zinc-500">
            Direction
          </Label>
          <div className="grid grid-cols-2 gap-3">
            <ControlButton
              active={direction === 'forward'}
              disabled={disabled || busy !== null}
              loading={busy === 'direction'}
              onClick={handleForward}
              activeClass="bg-emerald-500 text-zinc-950 hover:bg-emerald-400 border-emerald-400"
              idleClass="border-zinc-700 bg-transparent text-emerald-300 hover:bg-emerald-500/10"
              icon={<ArrowUpFromLine className="h-4 w-4" />}
              label="FORWARD"
            />
            <ControlButton
              active={direction === 'reverse'}
              disabled={disabled || busy !== null}
              loading={busy === 'direction'}
              onClick={handleReverse}
              activeClass="bg-amber-500 text-zinc-950 hover:bg-amber-400 border-amber-400"
              idleClass="border-zinc-700 bg-transparent text-amber-300 hover:bg-amber-500/10"
              icon={<ArrowDownToLine className="h-4 w-4" />}
              label="REVERSE"
            />
          </div>
          <p className="text-[11px] text-zinc-500">
            Mengubah field <code className="text-zinc-400">direction</code> saja.
          </p>
        </section>

        <div className="h-px bg-zinc-800" />

        {/* Setpoint + PID */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <Label className="text-[11px] uppercase tracking-wide text-zinc-500 flex items-center gap-1.5">
              <Gauge className="h-3.5 w-3.5" />
              Setpoint &amp; PID Parameters
            </Label>
            {dirty && (
              <span className="text-[10px] text-amber-400">unsaved</span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <NumberField
              label="Setpoint RPM"
              value={setpoint}
              onChange={(v) => {
                setSetpoint(v)
                markDirty()
              }}
              step={1}
              min={0}
            />
            <NumberField
              label="Kp"
              value={kp}
              onChange={(v) => {
                setKp(v)
                markDirty()
              }}
              step={0.01}
              min={0}
            />
            <NumberField
              label="Ki"
              value={ki}
              onChange={(v) => {
                setKi(v)
                markDirty()
              }}
              step={0.01}
              min={0}
            />
            <NumberField
              label="Kd"
              value={kd}
              onChange={(v) => {
                setKd(v)
                markDirty()
              }}
              step={0.001}
              min={0}
            />
          </div>

          <Button
            onClick={handleApply}
            disabled={disabled || busy !== null || !dirty}
            className="w-full bg-emerald-500 text-zinc-950 hover:bg-emerald-400 disabled:opacity-40 gap-2"
          >
            {busy === 'apply' ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sliders className="h-4 w-4" />
            )}
            APPLY (Setpoint &amp; PID)
          </Button>
          <p className="text-[11px] text-zinc-500">
            APPLY hanya menulis <code className="text-zinc-400">setpoint, kp, ki, kd</code>. Status START/STOP &amp; arah tidak terpengaruh.
          </p>
        </section>

        {!hasControl && (
          <div className="rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-300">
            Node <code>/MOTOR/motor/control</code> belum tersedia di database. Perintah yang dikirim akan membuat node tersebut.
          </div>
        )}

        {pidSummary && (
          <div className="rounded-md border border-zinc-800 bg-zinc-950/50 px-3 py-2 text-[11px] text-zinc-400 font-mono">
            PID = {pidSummary.kP}·e + {pidSummary.kI}·∫e + {pidSummary.kD}·de/dt
          </div>
        )}
      </CardContent>
    </Card>
  )
}

interface ControlButtonProps {
  active: boolean
  disabled?: boolean
  loading?: boolean
  onClick: () => void
  icon: React.ReactNode
  label: string
  activeClass: string
  idleClass: string
}

function ControlButton({
  active,
  disabled,
  loading,
  onClick,
  icon,
  label,
  activeClass,
  idleClass,
}: ControlButtonProps) {
  return (
    <Button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'h-12 text-sm font-semibold tracking-wide border gap-2 transition-colors',
        active ? activeClass : idleClass,
        disabled && !loading && 'opacity-50'
      )}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : icon}
      {label}
    </Button>
  )
}

interface NumberFieldProps {
  label: string
  value: string
  onChange: (v: string) => void
  step?: number
  min?: number
}

function NumberField({ label, value, onChange, step, min }: NumberFieldProps) {
  return (
    <div className="space-y-1.5">
      <Label className="text-[11px] uppercase tracking-wide text-zinc-500">
        {label}
      </Label>
      <Input
        type="number"
        inputMode="decimal"
        step={step}
        min={min}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="bg-zinc-950 border-zinc-800 text-zinc-100 font-mono text-sm h-10"
      />
    </div>
  )
}
