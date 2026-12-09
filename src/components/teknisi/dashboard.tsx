'use client'

import { useMemo, useState } from 'react'
import {
  LEVELS,
  QUIZ,
  SHOP,
  rupiah,
  rankOf,
  type Progress,
} from '@/lib/teknisi-data'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

interface DashboardProps {
  progress: Progress
  onPlay: (levelId: number) => void
  onReset: () => void
  onProgressUpdate: (patch: Partial<Progress>) => void
}

// Component symbol SVGs (from the original app.py SYM dict)
const SYM: Record<string, { svg: string; desc: string }> = {
  Lampu: {
    svg: '<circle cx="60" cy="35" r="18"/><path d="M47 22L73 48M73 22L47 48M10 35H42M78 35H110"/>',
    desc: 'Menyala bila dapat phase dan netral.',
  },
  Saklar: {
    svg: '<path d="M10 45H40M82 45H110M40 45L78 22"/><circle cx="40" cy="45" r="3"/><circle cx="82" cy="45" r="3"/>',
    desc: 'Membuka atau menutup jalur phase.',
  },
  'Stop kontak': {
    svg: '<rect x="35" y="12" width="50" height="46" rx="8"/><circle cx="50" cy="28" r="3"/><circle cx="70" cy="28" r="3"/><path d="M52 46Q60 54 68 46"/>',
    desc: 'Menyuplai alat; punya lubang ground.',
  },
  MCB: {
    svg: '<path d="M10 35H38M82 35H110"/><rect x="38" y="16" width="44" height="38" rx="4"/><path d="M48 44Q60 20 72 44"/>',
    desc: 'Memutus arus saat beban berlebih.',
  },
  Ground: {
    svg: '<path d="M60 8V34M36 34H84M45 44H75M54 54H66"/>',
    desc: 'Membuang arus bocor ke tanah.',
  },
  ELCB: {
    svg: '<path d="M10 35H34M86 35H110"/><rect x="34" y="12" width="52" height="46" rx="4"/><circle cx="60" cy="35" r="10"/><path d="M60 25V35L67 40"/>',
    desc: 'Memutus listrik saat ada arus bocor.',
  },
}

export function Dashboard({
  progress,
  onPlay,
  onReset,
  onProgressUpdate,
}: DashboardProps) {
  const [quizAnswers, setQuizAnswers] = useState<(string | null)[]>(
    () => QUIZ.map(() => null)
  )
  const [quizSubmitted, setQuizSubmitted] = useState(false)

  const score = useMemo(() => {
    if (!quizSubmitted) return null
    return QUIZ.reduce(
      (acc, [, opts, k], i) => acc + (quizAnswers[i] === opts[k] ? 1 : 0),
      0
    )
  }, [quizSubmitted, quizAnswers])

  const handleQuizSubmit = () => {
    setQuizSubmitted(true)
    const sc = QUIZ.reduce(
      (acc, [, opts, k], i) => acc + (quizAnswers[i] === opts[k] ? 1 : 0),
      0
    )
    if (sc >= 4 && !progress.quiz_bonus) {
      onProgressUpdate({ money: progress.money + 50000, quiz_bonus: true })
    }
  }

  const handleBuy = (key: string, cost: number) => {
    if (progress[key as keyof Progress]) return
    if (progress.money < cost) return
    onProgressUpdate({
      money: progress.money - cost,
      [key]: true,
    } as Partial<Progress>)
  }

  return (
    <div className="space-y-5">
      {/* Header metrics */}
      <div className="grid grid-cols-3 gap-3">
        <Metric label="PANGKAT" value={rankOf(progress)} />
        <Metric
          label="SALDO"
          value={rupiah(progress.money)}
          accent="amber"
        />
        <Metric
          label="BINTANG"
          value={String(
            Object.values(progress.stars).reduce((a, b) => a + b, 0)
          )}
          accent="green"
        />
      </div>

      <Tabs defaultValue="orderan" className="w-full">
        <TabsList className="bg-[#0c2f29] border border-[#1d6b55] grid grid-cols-3 sm:grid-cols-6 h-auto p-1">
          <TabTrigger value="orderan" icon="📋" label="Orderan" />
          <TabTrigger value="sekolah" icon="🎓" label="Sekolah" />
          <TabTrigger value="komponen" icon="🔌" label="Komponen" />
          <TabTrigger value="kuis" icon="🧠" label="Kuis" />
          <TabTrigger value="toko" icon="🛒" label="Toko" />
          <TabTrigger value="info" icon="ℹ️" label="Info" />
        </TabsList>

        {/* Orderan */}
        <TabsContent value="orderan" className="space-y-3 mt-3">
          {LEVELS.slice(1).map((L) => {
            const locked = L.id > progress.unlocked
            const stars = progress.stars[String(L.id)] ?? 0
            return (
              <Card
                key={L.id}
                className="bg-[rgba(2,16,13,0.72)] border-[#1d6b55] rounded-[10px]"
              >
                <CardContent className="p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <h3 className="font-[Orbitron,sans-serif] text-[#ffb800] font-semibold tracking-wide text-sm">
                      LEVEL {L.id} · {L.client}
                    </h3>
                    <span className="text-sm">
                      {locked
                        ? '🔒'
                        : '★'.repeat(stars) + '☆'.repeat(3 - stars)}
                    </span>
                  </div>
                  {locked ? (
                    <p className="text-xs text-[#7fb8a8]">
                      Selesaikan level sebelumnya untuk membuka orderan ini.
                    </p>
                  ) : (
                    <>
                      {L.chat?.map((line, i) => (
                        <div
                          key={i}
                          className="bg-[#0b2b25] border border-[#1d6b55] rounded-xl px-3 py-2 text-sm text-[#d6efe6]"
                        >
                          <span className="mr-1">{L.ava}</span>
                          {line}
                        </div>
                      ))}
                      <p className="text-sm">
                        <span className="text-[#b9d8cf]">Tugas: </span>
                        {L.task}
                      </p>
                      <p className="text-xs text-[#7fb8a8]">📘 {L.learn}</p>
                      {L.id === 1 && !progress.tut ? (
                        <p className="text-xs text-cyan-300">
                          Selesaikan Sekolah Teknisi dulu (tab Sekolah) sebelum
                          Level 1.
                        </p>
                      ) : (
                        <Button
                          onClick={() => onPlay(L.id)}
                          className="bg-gradient-to-b from-[#ffc933] to-[#e5a100] text-[#1a1200] font-extrabold border-0 hover:brightness-110 shadow-[0_3px_0_#8a6200]"
                        >
                          ▶ TERIMA ORDERAN
                        </Button>
                      )}
                    </>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </TabsContent>

        {/* Sekolah */}
        <TabsContent value="sekolah" className="space-y-4 mt-3">
          <Section title="1. KENALAN ALAT">
            <div className="flex flex-wrap gap-3 text-sm">
              <Badge color="red">Phase · merah</Badge>
              <Badge color="blue">Netral · biru</Badge>
              <Badge color="green">Ground · kuning-hijau</Badge>
            </div>
            <p className="text-sm text-[#d6efe6] mt-2">
              <b>MCB</b> memutus arus saat beban berlebih.{' '}
              <b>Saklar</b> membuka dan menutup jalur ke lampu.{' '}
              <b>Stop kontak</b> menyuplai alat listrik. <b>Lampu</b> menyala
              bila dapat phase dan netral.
            </p>
          </Section>
          <Section title="2. ATURAN AMAN">
            <p className="text-sm text-[#d6efe6]">
              ✅ Matikan MCB dulu sebelum memasang kabel (kalau tidak, kesetrum
              dan nyawa berkurang).
            </p>
            <p className="text-sm text-[#d6efe6]">
              ✅ Jangan sambung phase ke netral: itu korslet. ✅ Jangan pegang
              kabel telanjang.
            </p>
          </Section>
          <Section title="3. CARA MAIN">
            <p className="text-sm text-[#d6efe6]">
              Klik kotak putus-putus untuk memasang komponen, lalu tarik kabel
              dari satu titik ke titik lain (atau klik dua titik berurutan).
              Phase: MCB → saklar → lampu. Netral: lampu → bus N. Stop kontak
              ambil phase langsung dari MCB.
            </p>
            <p className="text-sm text-[#d6efe6] mt-1">
              <b>Praktik: </b>
              {progress.tut ? '✔ sudah lulus' : 'pasang 1 lampu dengan saklar.'}
            </p>
            <Button
              onClick={() => onPlay(0)}
              className="bg-gradient-to-b from-[#ffc933] to-[#e5a100] text-[#1a1200] font-extrabold border-0 hover:brightness-110 shadow-[0_3px_0_#8a6200]"
            >
              🔧 MULAI PRAKTIK 1 LAMPU
            </Button>
          </Section>
        </TabsContent>

        {/* Komponen */}
        <TabsContent value="komponen" className="space-y-4 mt-3">
          <Section title="SIMBOL KOMPONEN">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {Object.entries(SYM).map(([name, { svg, desc }]) => (
                <div
                  key={name}
                  className="bg-[#02100d] border border-[#1d6b55] rounded-[10px] p-2 text-center"
                >
                  <svg
                    viewBox="0 0 120 70"
                    className="w-full h-[70px] stroke-[#5ff2c0] stroke-[3px] fill-none stroke-linecap-round stroke-linejoin-round"
                    dangerouslySetInnerHTML={{ __html: svg }}
                  />
                  <b className="text-[#ffb800] font-[Orbitron,sans-serif] text-xs">
                    {name}
                  </b>
                  <p className="text-xs text-[#b9d8cf] mt-0.5">{desc}</p>
                </div>
              ))}
            </div>
          </Section>
          <Section title="SERI vs PARALEL">
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-[#02100d] border border-[#1d6b55] rounded-[10px] p-2 text-center">
                <svg
                  viewBox="0 0 120 70"
                  className="w-full h-[70px] stroke-[#5ff2c0] stroke-[3px] fill-none"
                  dangerouslySetInnerHTML={{
                    __html:
                      '<path d="M10 35H30M90 35H110"/><circle cx="45" cy="35" r="12"/><circle cx="75" cy="35" r="12"/>',
                  }}
                />
                <b className="text-[#ffb800] font-[Orbitron,sans-serif] text-xs">
                  Seri
                </b>
                <p className="text-xs text-[#b9d8cf] mt-0.5">
                  Satu jalur. Satu lampu putus, semua padam.
                </p>
              </div>
              <div className="bg-[#02100d] border border-[#1d6b55] rounded-[10px] p-2 text-center">
                <svg
                  viewBox="0 0 120 70"
                  className="w-full h-[70px] stroke-[#5ff2c0] stroke-[3px] fill-none"
                  dangerouslySetInnerHTML={{
                    __html:
                      '<path d="M10 35H30M90 35H110M30 18V52M90 18V52M30 18H48M72 18H90M30 52H48M72 52H90"/><circle cx="60" cy="18" r="11"/><circle cx="60" cy="52" r="11"/>',
                  }}
                />
                <b className="text-[#ffb800] font-[Orbitron,sans-serif] text-xs">
                  Paralel
                </b>
                <p className="text-xs text-[#b9d8cf] mt-0.5">
                  Tiap lampu punya jalur sendiri. Satu putus, yang lain tetap
                  nyala.
                </p>
              </div>
            </div>
          </Section>
          <div className="bg-[#0b2b25] border border-[#1d6b55] rounded-xl px-3 py-2 text-xs text-[#b9d8cf]">
            Tegangan listrik rumah di Indonesia sekitar 220 V. Arus hanya
            mengalir pada rangkaian tertutup: phase → beban → netral.
          </div>
        </TabsContent>

        {/* Kuis */}
        <TabsContent value="kuis" className="space-y-3 mt-3">
          <Section title="KUIS TEKNISI">
            <p className="text-xs text-[#7fb8a8]">
              Jawab semua soal. Nilai 4 ke atas mendapat bonus Rp50.000 (sekali
              saja).
            </p>
            <div className="space-y-3">
              {QUIZ.map(([q, opts], i) => (
                <div
                  key={i}
                  className="bg-[#0b2b25] border border-[#1d6b55] rounded-xl px-3 py-2"
                >
                  <p className="text-sm text-[#d6efe6] mb-2">
                    {i + 1}. {q}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {opts.map((opt) => {
                      const selected = quizAnswers[i] === opt
                      const correct =
                        quizSubmitted && opt === opts[QUIZ[i][2]]
                      const wrong =
                        quizSubmitted &&
                        selected &&
                        opt !== opts[QUIZ[i][2]]
                      return (
                        <button
                          key={opt}
                          type="button"
                          disabled={quizSubmitted}
                          onClick={() =>
                            setQuizAnswers((prev) => {
                              const next = [...prev]
                              next[i] = opt
                              return next
                            })
                          }
                          className={
                            'px-3 py-1.5 rounded-md text-xs font-mono border transition-colors ' +
                            (correct
                              ? 'bg-[#0c2f29] border-[#39ff88] text-[#39ff88]'
                              : wrong
                                ? 'bg-[#2a0f12] border-[#ff3b50] text-[#ff8a98]'
                                : selected
                                  ? 'bg-[#0c2f29] border-[#39ff88] text-[#d6efe6]'
                                  : 'bg-[#02100d] border-[#1d6b55] text-[#b9d8cf] hover:border-[#39ff88]')
                          }
                        >
                          {opt}
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
            <Button
              onClick={handleQuizSubmit}
              disabled={quizAnswers.some((a) => a === null) || quizSubmitted}
              className="bg-gradient-to-b from-[#ffc933] to-[#e5a100] text-[#1a1200] font-extrabold border-0 hover:brightness-110 shadow-[0_3px_0_#8a6200] disabled:opacity-40"
            >
              KIRIM JAWABAN
            </Button>
            {score !== null && (
              <p
                className={
                  'text-sm font-semibold ' +
                  (score >= 4 ? 'text-[#39ff88]' : 'text-[#ff8a98]')
                }
              >
                Nilai kamu: {score}/{QUIZ.length}
                {score >= 4 &&
                  progress.quiz_bonus &&
                  ' · Bonus Rp50.000 sudah masuk!'}
              </p>
            )}
          </Section>
        </TabsContent>

        {/* Toko */}
        <TabsContent value="toko" className="space-y-3 mt-3">
          {SHOP.map(([key, name, cost, desc]) => {
            const owned = Boolean(progress[key as keyof Progress])
            const canAfford = progress.money >= cost
            return (
              <Card
                key={key as string}
                className="bg-[rgba(2,16,13,0.72)] border-[#1d6b55] rounded-[10px]"
              >
                <CardContent className="p-4 flex items-center justify-between gap-3 flex-wrap">
                  <div className="space-y-1">
                    <p className="text-sm text-[#d6efe6] font-semibold">
                      {name} ·{' '}
                      <span className="text-[#ffb800]">{rupiah(cost)}</span>
                    </p>
                    <p className="text-xs text-[#7fb8a8]">{desc}</p>
                  </div>
                  {owned ? (
                    <span className="text-xs text-[#39ff88] font-mono">
                      ✔ Dimiliki
                    </span>
                  ) : (
                    <Button
                      onClick={() => handleBuy(key as string, cost)}
                      disabled={!canAfford}
                      className="bg-gradient-to-b from-[#ffc933] to-[#e5a100] text-[#1a1200] font-extrabold border-0 hover:brightness-110 shadow-[0_3px_0_#8a6200] disabled:opacity-40"
                    >
                      BELI
                    </Button>
                  )}
                </CardContent>
              </Card>
            )
          })}
          {progress.gloves || progress.tespen ? (
            <p className="text-xs text-[#7fb8a8]">
              Item terpasang otomatis di level berikutnya.
            </p>
          ) : null}
        </TabsContent>

        {/* Info */}
        <TabsContent value="info" className="space-y-3 mt-3">
          <Section title="SISTEM NILAI">
            <p className="text-sm text-[#d6efe6]">
              Bintang 1-3 tergantung waktu dan jumlah kesalahan. Bayaran =
              bintang × Rp50.000 × nomor level. Korslet atau kesetrum
              mengurangi nyawa; nyawa habis berarti game over.
            </p>
          </Section>
          <Section title="YANG DPELAJARI PER LEVEL">
            <ul className="text-sm text-[#d6efe6] space-y-1 list-disc list-inside">
              {LEVELS.slice(1).map((L) => (
                <li key={L.id}>
                  Level {L.id}: {L.learn}
                </li>
              ))}
            </ul>
          </Section>
          <details className="bg-[#0b2b25] border border-[#1d6b55] rounded-xl px-3 py-2">
            <summary className="text-sm text-[#ffb800] cursor-pointer">
              Reset semua progres
            </summary>
            <div className="mt-2">
              <Button
                onClick={onReset}
                variant="outline"
                className="border-[#ff3b50] text-[#ff8a98] hover:bg-[#2a0f12] bg-transparent"
              >
                Hapus progres
              </Button>
            </div>
          </details>
        </TabsContent>
      </Tabs>
    </div>
  )
}

function Metric({
  label,
  value,
  accent = 'amber',
}: {
  label: string
  value: string
  accent?: 'amber' | 'green'
}) {
  const valueColor =
    accent === 'green' ? 'text-[#39ff88]' : 'text-[#ffb800]'
  return (
    <div className="bg-[#02100d] border border-[#1d6b55] rounded-lg px-3 py-2 shadow-[inset_0_0_14px_rgba(0,255,150,0.08)]">
      <p className="text-[10px] sm:text-xs text-[#7fb8a8] uppercase tracking-wide">
        {label}
      </p>
      <p
        className={
          'font-mono text-base sm:text-xl font-semibold truncate ' +
          valueColor
        }
      >
        {value}
      </p>
    </div>
  )
}

function Section({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <div className="bg-[rgba(2,16,13,0.72)] border border-[#1d6b55] rounded-[10px] p-4 space-y-2">
      <h3 className="font-[Orbitron,sans-serif] text-[#ffb800] font-semibold tracking-wide text-sm">
        {title}
      </h3>
      {children}
    </div>
  )
}

function TabTrigger({
  value,
  icon,
  label,
}: {
  value: string
  icon: string
  label: string
}) {
  return (
    <TabsTrigger
      value={value}
      className="data-[state=active]:text-[#39ff88] data-[state=active]:bg-[#02100d] text-[#7fb8a8] font-[Orbitron,sans-serif] text-[0.7rem] sm:text-xs gap-1"
    >
      <span>{icon}</span>
      <span>{label}</span>
    </TabsTrigger>
  )
}

function Badge({
  color,
  children,
}: {
  color: 'red' | 'blue' | 'green'
  children: React.ReactNode
}) {
  const colors = {
    red: 'bg-red-500/15 text-red-300 border-red-500/40',
    blue: 'bg-blue-500/15 text-blue-300 border-blue-500/40',
    green: 'bg-green-500/15 text-green-300 border-green-500/40',
  }
  return (
    <span
      className={
        'px-2 py-0.5 rounded-md border text-xs font-mono ' + colors[color]
      }
    >
      {children}
    </span>
  )
}
