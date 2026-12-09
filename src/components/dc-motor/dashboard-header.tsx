'use client'

import { Activity, Cpu, Settings2 } from 'lucide-react'
import type { FirebaseConfig } from '@/lib/firebase-client'
import type {
  FirebaseConnState,
  TelemetryFeedState,
} from '@/hooks/use-motor-control'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ConfigDialog } from './config-dialog'

interface DashboardHeaderProps {
  config: FirebaseConfig | null
  firebaseState: FirebaseConnState
  firebaseError: string | null
  telemetryFeed: TelemetryFeedState
  onSaveConfig: (cfg: FirebaseConfig) => void
  onDisconnect: () => void
}

const firebaseStateMap: Record<
  FirebaseConnState,
  { label: string; dot: string; text: string; bg: string }
> = {
  connected: {
    label: 'Firebase Connected',
    dot: 'bg-emerald-400',
    text: 'text-emerald-300',
    bg: 'bg-emerald-500/10 border-emerald-500/30',
  },
  connecting: {
    label: 'Connecting',
    dot: 'bg-amber-400 animate-pulse',
    text: 'text-amber-300',
    bg: 'bg-amber-500/10 border-amber-500/30',
  },
  disconnected: {
    label: 'Disconnected',
    dot: 'bg-zinc-500',
    text: 'text-zinc-400',
    bg: 'bg-zinc-500/10 border-zinc-500/30',
  },
  error: {
    label: 'Connection Error',
    dot: 'bg-red-500',
    text: 'text-red-300',
    bg: 'bg-red-500/10 border-red-500/30',
  },
}

const feedStateMap: Record<
  TelemetryFeedState,
  { label: string; dot: string; text: string; bg: string }
> = {
  receiving: {
    label: 'Receiving Telemetry',
    dot: 'bg-emerald-400',
    text: 'text-emerald-300',
    bg: 'bg-emerald-500/10 border-emerald-500/30',
  },
  'no-data': {
    label: 'No Telemetry Yet',
    dot: 'bg-zinc-500',
    text: 'text-zinc-400',
    bg: 'bg-zinc-500/10 border-zinc-500/30',
  },
  stale: {
    label: 'Telemetry Stale',
    dot: 'bg-amber-400',
    text: 'text-amber-300',
    bg: 'bg-amber-500/10 border-amber-500/30',
  },
}

export function DashboardHeader({
  config,
  firebaseState,
  firebaseError,
  telemetryFeed,
  onSaveConfig,
  onDisconnect,
}: DashboardHeaderProps) {
  const fb = firebaseStateMap[firebaseState]
  const feed = feedStateMap[telemetryFeed]

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-800 bg-zinc-950/90 backdrop-blur supports-[backdrop-filter]:bg-zinc-950/70">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-3 flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center justify-center h-10 w-10 rounded-lg bg-emerald-500/10 border border-emerald-500/30 shrink-0">
            <Cpu className="h-5 w-5 text-emerald-400" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-bold tracking-tight text-zinc-100 leading-tight truncate">
              DC Motor Control System
            </h1>
            <p className="text-[11px] sm:text-xs text-zinc-500 leading-tight truncate">
              ESP32 &middot; PID &middot; Firebase RTDB
              {config?.projectId && (
                <span className="text-zinc-400"> &middot; {config.projectId}</span>
              )}
            </p>
          </div>
        </div>

        <div className="ml-auto flex items-center gap-2 flex-wrap">
          <Badge
            variant="outline"
            className={`gap-1.5 px-2.5 py-1 ${fb.bg} ${fb.text} border`}
          >
            <span className={`h-2 w-2 rounded-full ${fb.dot}`} />
            <span className="text-[11px] font-medium">{fb.label}</span>
          </Badge>

          <Badge
            variant="outline"
            className={`gap-1.5 px-2.5 py-1 ${feed.bg} ${feed.text} border hidden sm:inline-flex`}
            title="Status aliran data telemetri dari ESP32 (bukan status online ESP32)"
          >
            <Activity className="h-3 w-3" />
            <span className="text-[11px] font-medium">{feed.label}</span>
          </Badge>

          <ConfigDialog
            config={config}
            onSave={onSaveConfig}
            onDisconnect={onDisconnect}
            trigger={
              <Button
                variant="outline"
                size="sm"
                className="border-zinc-700 bg-transparent text-zinc-300 hover:bg-zinc-800 hover:text-zinc-100 gap-1.5"
              >
                <Settings2 className="h-4 w-4" />
                <span className="hidden sm:inline">Config</span>
              </Button>
            }
          />
        </div>
      </div>

      {firebaseError && (
        <div className="border-t border-red-500/30 bg-red-500/10 px-4 sm:px-6 py-2">
          <p className="text-xs text-red-300 font-mono break-all">
            {firebaseError}
          </p>
        </div>
      )}
    </header>
  )
}
