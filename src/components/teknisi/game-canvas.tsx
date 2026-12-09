'use client'

import { useCallback, useEffect, useRef } from 'react'
import { GameEngine, type GameResult } from './game-engine'
import type { Progress } from '@/lib/teknisi-data'

interface GameCanvasProps {
  levelId: number
  progress: Progress
  onWin: (result: GameResult, updatedProgress: Progress) => void
  onQuit: () => void
}

const W = 900
const H = 700

export function GameCanvas({ levelId, progress, onWin, onQuit }: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const engineRef = useRef<GameEngine | null>(null)
  // Keep latest callbacks in refs so the engine always calls the freshest ones
  // without re-creating the engine on every parent re-render.
  const onWinRef = useRef(onWin)
  const onQuitRef = useRef(onQuit)
  const progressRef = useRef(progress)

  // Sync refs after each render (refs must not be mutated during render).
  useEffect(() => {
    onWinRef.current = onWin
    onQuitRef.current = onQuit
    progressRef.current = progress
  })

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const engine = new GameEngine(ctx, levelId, progressRef.current, {
      onWin: (r, p) => onWinRef.current(r, p),
      onQuit: () => onQuitRef.current(),
    })
    engineRef.current = engine
    engine.start()

    const toWorld = (clientX: number, clientY: number): [number, number] => {
      const rect = canvas.getBoundingClientRect()
      const sx = W / rect.width
      const sy = H / rect.height
      return [(clientX - rect.left) * sx, (clientY - rect.top) * sy]
    }

    const handleDown = (e: MouseEvent) => {
      e.preventDefault()
      engine.down(toWorld(e.clientX, e.clientY))
    }
    const handleMove = (e: MouseEvent) => {
      engine.move(toWorld(e.clientX, e.clientY))
    }
    const handleUp = (e: MouseEvent) => {
      engine.up(toWorld(e.clientX, e.clientY))
    }
    const handleTouchDown = (e: TouchEvent) => {
      if (e.touches.length) {
        e.preventDefault()
        const t = e.touches[0]
        engine.down(toWorld(t.clientX, t.clientY))
      }
    }
    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length) {
        const t = e.touches[0]
        engine.move(toWorld(t.clientX, t.clientY))
      }
    }
    const handleTouchUp = (e: TouchEvent) => {
      const t = e.changedTouches[0]
      engine.up(toWorld(t.clientX, t.clientY))
    }

    canvas.addEventListener('mousedown', handleDown)
    canvas.addEventListener('mousemove', handleMove)
    window.addEventListener('mouseup', handleUp)
    canvas.addEventListener('touchstart', handleTouchDown, { passive: false })
    canvas.addEventListener('touchmove', handleTouchMove, { passive: false })
    canvas.addEventListener('touchend', handleTouchUp)

    return () => {
      engine.stop()
      canvas.removeEventListener('mousedown', handleDown)
      canvas.removeEventListener('mousemove', handleMove)
      window.removeEventListener('mouseup', handleUp)
      canvas.removeEventListener('touchstart', handleTouchDown)
      canvas.removeEventListener('touchmove', handleTouchMove)
      canvas.removeEventListener('touchend', handleTouchUp)
    }
  }, [levelId])

  const handleClose = useCallback(() => {
    onQuitRef.current()
  }, [])

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center p-2 sm:p-4">
      <div className="w-full max-w-4xl flex items-center justify-between mb-2 px-1">
        <span className="text-xs text-zinc-400 font-mono">
          Klik kotak putus-putus untuk memasang komponen, lalu tarik kabel antar
          terminal. Matikan MCB sebelum menyentuh kabel.
        </span>
        <button
          onClick={handleClose}
          className="shrink-0 ml-3 px-3 py-1.5 rounded-md bg-red-500/90 text-white text-xs font-semibold hover:bg-red-400"
        >
          Tutup ✕
        </button>
      </div>
      <div className="w-full max-w-4xl rounded-lg overflow-hidden border border-emerald-700/40 shadow-[0_0_40px_rgba(57,255,136,0.15)] bg-black">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          className="block w-full h-auto touch-none cursor-pointer"
        />
      </div>
    </div>
  )
}
