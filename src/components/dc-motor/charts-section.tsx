'use client'

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
  type ChartData,
  type ChartOptions,
} from 'chart.js'
import { Line } from 'react-chartjs-2'
import { useMemo } from 'react'
import { Activity, TrendingDown, Zap } from 'lucide-react'
import type { ChartPoint } from '@/hooks/use-motor-control'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

// Register Chart.js modules once for all charts.
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
)

const GRID = 'rgba(255,255,255,0.06)'
const TICK = 'rgba(161,161,170,0.7)'

function baseOptions(yTitle: string): ChartOptions<'line'> {
  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 250 },
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: {
        display: true,
        position: 'top',
        align: 'end',
        labels: {
          color: 'rgba(244,244,245,0.8)',
          boxWidth: 10,
          boxHeight: 10,
          usePointStyle: true,
          pointStyle: 'circle',
          font: { size: 10 },
        },
      },
      tooltip: {
        backgroundColor: 'rgba(9,9,11,0.95)',
        borderColor: 'rgba(63,63,70,1)',
        borderWidth: 1,
        titleColor: 'rgba(244,244,245,1)',
        bodyColor: 'rgba(212,212,216,1)',
        padding: 10,
        cornerRadius: 6,
        displayColors: true,
      },
    },
    scales: {
      x: {
        grid: { color: GRID, drawTicks: false },
        ticks: {
          color: TICK,
          font: { size: 9 },
          maxRotation: 0,
          autoSkip: true,
          maxTicksLimit: 6,
        },
        border: { color: GRID },
      },
      y: {
        grid: { color: GRID },
        ticks: {
          color: TICK,
          font: { size: 9 },
        },
        border: { color: GRID },
        title: {
          display: true,
          text: yTitle,
          color: 'rgba(161,161,170,0.8)',
          font: { size: 10 },
        },
      },
    },
  }
}

interface MotorChartProps {
  title: string
  icon: React.ReactNode
  history: ChartPoint[]
  datasets: ChartData<'line'>['datasets']
  yTitle: string
  emptyHint?: string
}

function MotorChart({
  title,
  icon,
  history,
  datasets,
  yTitle,
  emptyHint,
}: MotorChartProps) {
  const options = useMemo(() => baseOptions(yTitle), [yTitle])
  const data: ChartData<'line'> = useMemo(
    () => ({
      labels: history.map((p) => p.label),
      datasets,
    }),
    [history, datasets]
  )

  return (
    <Card className="bg-zinc-900/70 border-zinc-800 flex flex-col">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-zinc-100 text-sm">
          {icon}
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-1 pb-3">
        <div className="relative h-44 sm:h-52 w-full">
          {history.length === 0 ? (
            <div className="absolute inset-0 flex items-center justify-center text-[11px] text-zinc-600">
              {emptyHint ?? 'Menunggu data telemetri dari ESP32...'}
            </div>
          ) : (
            <Line data={data} options={options} />
          )}
        </div>
      </CardContent>
    </Card>
  )
}

interface ChartsSectionProps {
  history: ChartPoint[]
}

export function ChartsSection({ history }: ChartsSectionProps) {
  const rpmData: ChartData<'line'>['datasets'] = useMemo(
    () => [
      {
        label: 'Actual RPM',
        data: history.map((p) => p.rpm),
        borderColor: 'rgba(16,185,129,1)',
        backgroundColor: 'rgba(16,185,129,0.12)',
        borderWidth: 2,
        tension: 0.3,
        pointRadius: 0,
        fill: true,
      },
      {
        label: 'Setpoint',
        data: history.map((p) => p.setpoint),
        borderColor: 'rgba(245,158,11,1)',
        backgroundColor: 'rgba(245,158,11,0.04)',
        borderWidth: 1.5,
        borderDash: [4, 4],
        tension: 0,
        pointRadius: 0,
        fill: false,
      },
    ],
    [history]
  )

  const pwmData: ChartData<'line'>['datasets'] = useMemo(
    () => [
      {
        label: 'PWM',
        data: history.map((p) => p.pwm),
        borderColor: 'rgba(34,211,238,1)',
        backgroundColor: 'rgba(34,211,238,0.12)',
        borderWidth: 2,
        tension: 0.3,
        pointRadius: 0,
        fill: true,
      },
    ],
    [history]
  )

  const currentData: ChartData<'line'>['datasets'] = useMemo(
    () => [
      {
        label: 'Current (A)',
        data: history.map((p) => p.current),
        borderColor: 'rgba(244,63,94,1)',
        backgroundColor: 'rgba(244,63,94,0.12)',
        borderWidth: 2,
        tension: 0.3,
        pointRadius: 0,
        fill: true,
      },
    ],
    [history]
  )

  const errorData: ChartData<'line'>['datasets'] = useMemo(
    () => [
      {
        label: 'PID Error',
        data: history.map((p) => p.error),
        borderColor: 'rgba(168,85,247,1)',
        backgroundColor: 'rgba(168,85,247,0.10)',
        borderWidth: 2,
        tension: 0.3,
        pointRadius: 0,
        fill: false,
      },
    ],
    [history]
  )

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
      <MotorChart
        title="RPM vs Setpoint"
        icon={<Activity className="h-4 w-4 text-emerald-400" />}
        history={history}
        datasets={rpmData}
        yTitle="RPM"
      />
      <MotorChart
        title="PWM Output"
        icon={<Zap className="h-4 w-4 text-cyan-400" />}
        history={history}
        datasets={pwmData}
        yTitle="PWM (0-255)"
      />
      <MotorChart
        title="Motor Current"
        icon={<Zap className="h-4 w-4 text-rose-400" />}
        history={history}
        datasets={currentData}
        yTitle="Ampere"
      />
      <MotorChart
        title="PID Error (Setpoint - RPM)"
        icon={<TrendingDown className="h-4 w-4 text-purple-400" />}
        history={history}
        datasets={errorData}
        yTitle="Error"
        emptyHint="Error dihitung dari Setpoint dikurangi RPM aktual..."
      />
    </div>
  )
}
