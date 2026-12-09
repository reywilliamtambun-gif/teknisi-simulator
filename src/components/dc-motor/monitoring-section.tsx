'use client'

import {
  Activity,
  ArrowDownToLine,
  ArrowUpFromLine,
  Gauge,
  Zap,
} from 'lucide-react'
import type { MotorControl, MotorTelemetry } from '@/lib/firebase-client'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

interface MonitoringSectionProps {
  control: MotorControl | null
  telemetry: MotorTelemetry | null
  hasTelemetry: boolean
}

export function MonitoringSection({
  control,
  telemetry,
  hasTelemetry,
}: MonitoringSectionProps) {
  const rpm = telemetry?.rpm ?? 0
  const setpoint = control?.setpoint ?? 0
  const pwm = telemetry?.pwm ?? 0
  const current = telemetry?.current ?? 0
  const running = telemetry?.running ?? false
  const direction = control?.direction ?? 'forward'

  const error = setpoint - rpm

  return (
    <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
      <MetricCard
        label="Actual RPM"
        value={hasTelemetry ? rpm.toFixed(2) : '--'}
        unit="RPM"
        icon={<Activity className="h-4 w-4" />}
        accent="emerald"
        sub={
          hasTelemetry
            ? `Target ${setpoint.toFixed(0)} RPM`
            : 'Menunggu data ESP32'
        }
      />
      <MetricCard
        label="Setpoint RPM"
        value={control ? setpoint.toFixed(2) : '--'}
        unit="RPM"
        icon={<Gauge className="h-4 w-4" />}
        accent="amber"
        sub={control ? 'Manual input' : 'Belum diatur'}
      />
      <MetricCard
        label="PWM Output"
        value={hasTelemetry ? String(Math.round(pwm)) : '--'}
        unit="/255"
        icon={<Zap className="h-4 w-4" />}
        accent="cyan"
        sub={
          hasTelemetry
            ? `${Math.round((pwm / 255) * 100)}% duty`
            : 'Menunggu data'
        }
      />
      <MetricCard
        label="Motor Current"
        value={hasTelemetry ? current.toFixed(3) : '--'}
        unit="A"
        icon={<Zap className="h-4 w-4" />}
        accent="rose"
        sub={hasTelemetry ? 'Aktual' : 'Menunggu data'}
      />
      <StatusCard
        running={running}
        direction={direction}
        error={error}
        hasTelemetry={hasTelemetry}
      />
    </div>
  )
}

type Accent = 'emerald' | 'amber' | 'cyan' | 'rose'

const accentMap: Record<
  Accent,
  { iconBg: string; iconText: string; value: string; sub: string; ring: string }
> = {
  emerald: {
    iconBg: 'bg-emerald-500/10 border-emerald-500/30',
    iconText: 'text-emerald-400',
    value: 'text-emerald-300',
    sub: 'text-zinc-500',
    ring: 'hover:border-emerald-500/40',
  },
  amber: {
    iconBg: 'bg-amber-500/10 border-amber-500/30',
    iconText: 'text-amber-400',
    value: 'text-amber-300',
    sub: 'text-zinc-500',
    ring: 'hover:border-amber-500/40',
  },
  cyan: {
    iconBg: 'bg-cyan-500/10 border-cyan-500/30',
    iconText: 'text-cyan-400',
    value: 'text-cyan-300',
    sub: 'text-zinc-500',
    ring: 'hover:border-cyan-500/40',
  },
  rose: {
    iconBg: 'bg-rose-500/10 border-rose-500/30',
    iconText: 'text-rose-400',
    value: 'text-rose-300',
    sub: 'text-zinc-500',
    ring: 'hover:border-rose-500/40',
  },
}

interface MetricCardProps {
  label: string
  value: string
  unit: string
  icon: React.ReactNode
  accent: Accent
  sub?: string
}

function MetricCard({ label, value, unit, icon, accent, sub }: MetricCardProps) {
  const a = accentMap[accent]
  return (
    <Card
      className={cn(
        'bg-zinc-900/70 border-zinc-800 transition-colors',
        a.ring
      )}
    >
      <CardContent className="p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] sm:text-[11px] uppercase tracking-wide text-zinc-500 font-medium truncate">
            {label}
          </span>
          <span
            className={cn(
              'inline-flex items-center justify-center h-7 w-7 rounded-md border',
              a.iconBg,
              a.iconText
            )}
          >
            {icon}
          </span>
        </div>
        <div className="mt-3 flex items-baseline gap-1.5">
          <span
            className={cn(
              'font-mono text-2xl sm:text-3xl font-bold tabular-nums leading-none',
              a.value
            )}
          >
            {value}
          </span>
          <span className="text-xs text-zinc-500">{unit}</span>
        </div>
        {sub && <p className="mt-2 text-[11px] text-zinc-500 truncate">{sub}</p>}
      </CardContent>
    </Card>
  )
}

interface StatusCardProps {
  running: boolean
  direction: 'forward' | 'reverse'
  error: number
  hasTelemetry: boolean
}

function StatusCard({
  running,
  direction,
  error,
  hasTelemetry,
}: StatusCardProps) {
  const statusLabel = hasTelemetry ? (running ? 'RUNNING' : 'STOPPED') : 'NO DATA'
  const statusColor = !hasTelemetry
    ? 'text-zinc-400'
    : running
      ? 'text-emerald-300'
      : 'text-red-300'
  const dotColor = !hasTelemetry
    ? 'bg-zinc-500'
    : running
      ? 'bg-emerald-400 animate-pulse'
      : 'bg-red-500'
  const cardRing = !hasTelemetry
    ? 'border-zinc-800'
    : running
      ? 'border-emerald-500/40'
      : 'border-red-500/40'

  return (
    <Card className={cn('bg-zinc-900/70 transition-colors', cardRing)}>
      <CardContent className="p-4 sm:p-5 h-full flex flex-col">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] sm:text-[11px] uppercase tracking-wide text-zinc-500 font-medium">
            Motor Status
          </span>
          <span
            className={cn(
              'inline-flex items-center justify-center h-7 w-7 rounded-md border bg-zinc-500/10 border-zinc-500/30',
              direction === 'forward' ? 'text-emerald-400' : 'text-amber-400'
            )}
          >
            {direction === 'forward' ? (
              <ArrowUpFromLine className="h-4 w-4" />
            ) : (
              <ArrowDownToLine className="h-4 w-4" />
            )}
          </span>
        </div>
        <div className="mt-3 flex items-center gap-2">
          <span className={cn('h-2.5 w-2.5 rounded-full', dotColor)} />
          <span
            className={cn(
              'font-mono text-xl sm:text-2xl font-bold tracking-wide leading-none',
              statusColor
            )}
          >
            {statusLabel}
          </span>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
          <div className="rounded-md bg-zinc-950/60 border border-zinc-800 px-2 py-1.5">
            <div className="text-zinc-500">Dir</div>
            <div className="text-zinc-200 font-mono uppercase">
              {direction}
            </div>
          </div>
          <div className="rounded-md bg-zinc-950/60 border border-zinc-800 px-2 py-1.5">
            <div className="text-zinc-500">PID Error</div>
            <div
              className={cn(
                'font-mono',
                Math.abs(error) < 1 ? 'text-emerald-300' : 'text-amber-300'
              )}
            >
              {hasTelemetry ? error.toFixed(2) : '--'}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
