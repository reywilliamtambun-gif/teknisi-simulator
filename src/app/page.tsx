'use client'

import { useState } from 'react'
import { useProgress } from '@/hooks/use-teknisi-progress'
import { Dashboard } from '@/components/teknisi/dashboard'
import { GameCanvas } from '@/components/teknisi/game-canvas'
import type { GameResult } from '@/components/teknisi/game-engine'
import type { Progress } from '@/lib/teknisi-data'

export default function Home() {
  const { progress, update, reset } = useProgress()
  const [playingLevel, setPlayingLevel] = useState<number | null>(null)

  const handleWin = (_result: GameResult, updatedProgress: Progress) => {
    // Persist the engine's progress (money, stars, unlocked, tut).
    update({
      money: updatedProgress.money,
      stars: updatedProgress.stars,
      unlocked: updatedProgress.unlocked,
      tut: updatedProgress.tut,
    })
  }

  const handleQuit = () => {
    setPlayingLevel(null)
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#07201c] text-[#d6efe6]">
      {/* Background texture: PCB dots + circuit traces */}
      <div
        className="fixed inset-0 pointer-events-none opacity-60"
        style={{
          backgroundImage:
            "radial-gradient(circle at 1px 1px, rgba(120,255,200,0.13) 1px, transparent 0)",
          backgroundSize: '22px 22px',
        }}
      />

      <header className="relative z-10 border-b border-[#1d6b55] bg-[#02100d]/80 backdrop-blur">
        <div className="mx-auto max-w-3xl px-4 py-4 text-center">
          <h1
            className="text-xl sm:text-2xl font-bold tracking-wide"
            style={{
              fontFamily: 'Orbitron, monospace',
              color: '#ffb800',
              textShadow: '0 0 14px rgba(255,184,0,0.55)',
            }}
          >
            ⚡ TEKNISI SIMULATOR
          </h1>
          <p className="text-xs sm:text-sm text-[#7fb8a8] mt-1 font-mono">
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#39ff88] mr-1.5 align-middle shadow-[0_0_8px_#39ff88]" />
            Instalasi Listrik Rumah · PT Listrik Jaya
          </p>
        </div>
      </header>

      <main className="relative z-10 flex-1 mx-auto w-full max-w-3xl px-4 py-5">
        <Dashboard
          progress={progress}
          onPlay={(levelId) => setPlayingLevel(levelId)}
          onReset={reset}
          onProgressUpdate={update}
        />
      </main>

      <footer className="relative z-10 mt-auto border-t border-[#1d6b55] bg-[#02100d]/80">
        <div className="mx-auto max-w-3xl px-4 py-3 text-center text-[11px] text-[#7fb8a8] font-mono">
          Teknisi Simulator · Media Pembelajaran Instalasi Listrik ·
          Next.js + HTML5 Canvas (siap deploy Vercel)
        </div>
      </footer>

      {playingLevel !== null && (
        <GameCanvas
          levelId={playingLevel}
          progress={progress}
          onWin={handleWin}
          onQuit={handleQuit}
        />
      )}
    </div>
  )
}
