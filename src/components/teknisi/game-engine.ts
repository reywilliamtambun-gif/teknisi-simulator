/**
 * Teknisi Simulator — game engine ported from teknisi_game.py (Pygame) to
 * HTML5 Canvas 2D. Pure logic + rendering; driven by a React wrapper.
 *
 * World coordinate space: 900 x 700 (matches the original Pygame window).
 */

import {
  build,
  getLevel,
  LESSON,
  rupiah,
  wireKey,
  type Built,
  type Level,
  type Progress,
  type WireKind,
} from '@/lib/teknisi-data'

// ---- dimensions ----
const W = 900
const H = 700
const OY = 88
const WH = 560

// ---- palette (PCB electronics theme) ----
const BOARD: C = [8, 32, 28]
const GRID: C = [18, 56, 48]
const TRACE: C = [14, 66, 54]
const METAL: C = [50, 58, 70]
const METAL_HI: C = [88, 102, 118]
const METAL_LO: C = [30, 36, 44]
const GOLD: C = [222, 184, 72]
const AMBER: C = [255, 184, 0]
const CYAN: C = [0, 229, 255]
const LEDG: C = [57, 255, 120]
const LEDR: C = [255, 59, 80]
const DARK: C = [4, 14, 12]
const INK: C = [214, 232, 226]
const MUT: C = [120, 160, 150]
const EDGE: C = [30, 100, 80]
const COL: Record<WireKind, C> = {
  P: [235, 64, 64],
  N: [41, 141, 235],
  G: [160, 225, 55],
}
const LIGHT: Record<WireKind, C> = {
  P: [255, 160, 160],
  N: [160, 210, 255],
  G: [220, 255, 150],
}

type C = [number, number, number]
const css = (c: C, a = 1) =>
  a >= 1 ? `rgb(${c[0]},${c[1]},${c[2]})` : `rgba(${c[0]},${c[1]},${c[2]},${a})`

type TermMap = Record<string, [number, number, WireKind]>
interface Rect {
  x: number
  y: number
  w: number
  h: number
}
const rectHit = (r: Rect, x: number, y: number) =>
  x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h

export interface GameResult {
  stars: number
  reward: number
  timeSec: number
  mistakes: number
  levelId: number
}

export interface EngineCallbacks {
  onWin?: (result: GameResult, updatedProgress: Progress) => void
  onQuit?: () => void
}

type MsgKind = '' | 'ok' | 'bad'

// ---- audio (Web Audio synthesis, mirrors Pygame Sfx class) ----
class Sfx {
  private ctx: AudioContext | null = null
  private cache = new Map<string, AudioBuffer>()
  mute = false

  private ensure(): AudioContext | null {
    if (typeof window === 'undefined') return null
    if (!this.ctx) {
      try {
        this.ctx = new (window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext)()
      } catch {
        this.ctx = null
      }
    }
    return this.ctx
  }

  resume() {
    const c = this.ensure()
    if (c && c.state === 'suspended') void c.resume()
  }

  private tone(freq: number, dur: number, wave: OscillatorType = 'sine', vol = 0.25) {
    if (this.mute) return
    const c = this.ensure()
    if (!c) return
    const key = `${freq}-${dur}-${wave}`
    let buf = this.cache.get(key)
    if (!buf) {
      const n = Math.floor(c.sampleRate * dur)
      buf = c.createBuffer(1, n, c.sampleRate)
      const data = buf.getChannelData(0)
      for (let i = 0; i < n; i++) {
        const t = i / c.sampleRate
        const env = 1 - i / n
        let v: number
        if (wave === 'square') v = Math.sin(2 * Math.PI * freq * t) > 0 ? 1 : -1
        else if (wave === 'saw') v = 2 * ((freq * t) % 1) - 1
        else v = Math.sin(2 * Math.PI * freq * t)
        data[i] = vol * env * v
      }
      this.cache.set(key, buf)
    }
    const src = c.createBufferSource()
    src.buffer = buf
    src.connect(c.destination)
    src.start()
  }

  ok() {
    this.tone(660, 0.12)
  }
  bad() {
    this.tone(180, 0.25, 'square')
  }
  zap() {
    this.tone(90, 0.45, 'saw', 0.4)
  }
  place() {
    this.tone(440, 0.08)
  }
  win() {
    this.tone(880, 0.45)
  }
}

// ---- helpers ----
function bezierCurve(p: [number, number], q: [number, number]): [number, number][] {
  const mx = (p[0] + q[0]) / 2
  const pts: [number, number][] = []
  for (let i = 0; i < 25; i++) {
    const t = i / 24
    const u = 1 - t
    pts.push([
      u * u * u * p[0] + 3 * u * u * t * mx + 3 * u * t * t * mx + t * t * t * q[0],
      u * u * u * p[1] + 3 * u * u * t * p[1] + 3 * u * t * t * q[1] + t * t * t * q[1],
    ])
  }
  return pts
}

function segDist(p: [number, number], a: [number, number], b: [number, number]): number {
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const t =
    dx === 0 && dy === 0
      ? 0
      : Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)))
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy)
}

function explain(a: string, b: string): string {
  const f = (p: string) => a.endsWith(p) || b.endsWith(p)
  if (f('.in')) return 'Phase (merah) dari MCB masuk ke saklar. Saklar membuka atau menutup jalur.'
  if (f('.out') && !a.startsWith('m') && !b.startsWith('m'))
    return 'Phase keluar dari saklar menuju lampu (seri dengan saklar).'
  if (a === 'N' || b === 'N') return 'Netral (biru) kembali ke bus N, jadi rangkaian tertutup.'
  if (a === 'G' || b === 'G') return 'Ground (kuning-hijau) menyalurkan arus bocor ke tanah.'
  return 'Stop kontak mengambil phase langsung dari MCB, tanpa lewat saklar.'
}

// Pre-rendered PCB background on an offscreen canvas.
function makeBackground(): HTMLCanvasElement {
  const cv = document.createElement('canvas')
  cv.width = W
  cv.height = WH
  const ctx = cv.getContext('2d')!
  ctx.fillStyle = css(BOARD)
  ctx.fillRect(0, 0, W, WH)
  // grid dots
  ctx.fillStyle = css(GRID)
  for (let x = 10; x < W; x += 22) {
    for (let y = 10; y < WH; y += 22) {
      ctx.fillRect(x, y, 1, 1)
    }
  }
  // random traces (seeded)
  let seed = 7
  const rnd = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff
    return seed / 0x7fffffff
  }
  ctx.strokeStyle = css(TRACE)
  ctx.lineWidth = 3
  for (let k = 0; k < 26; k++) {
    let x = Math.floor(rnd() * (W / 22)) * 22
    let y = Math.floor(rnd() * (WH / 22)) * 22
    const pts: [number, number][] = [[x, y]]
    const steps = 2 + Math.floor(rnd() * 3)
    const dirs = [[1, 0], [0, 1], [1, 1], [-1, 1], [-1, 0], [0, -1]]
    for (let s = 0; s < steps; s++) {
      const d = dirs[Math.floor(rnd() * dirs.length)]
      const n = (2 + Math.floor(rnd() * 5)) * 22
      x += d[0] * n
      y += d[1] * n
      pts.push([x, y])
    }
    ctx.beginPath()
    ctx.moveTo(pts[0][0], pts[0][1])
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1])
    ctx.stroke()
    ctx.fillStyle = css(TRACE)
    for (const [px, py] of [pts[0], pts[pts.length - 1]]) {
      ctx.beginPath()
      ctx.arc(px, py, 5, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  return cv
}

export class GameEngine {
  private ctx: CanvasRenderingContext2D
  private levelId: number
  private baseProgress: Progress
  private cb: EngineCallbacks
  private sfx = new Sfx()
  private rafId: number | null = null
  private running = false
  private mouse: [number, number] = [0, 0]
  private bg: HTMLCanvasElement | null = null

  // game state
  private S: Progress
  private L: Level
  private B: Built
  private ids: Set<string>
  private maxLives: number
  private lives: number
  private fl: string[]
  private w: string[]
  private on = true
  private mist = 0
  private t0 = 0
  private tfin = 0
  private lit = new Set<string>()
  private pl = new Set<string>()
  private sel: string | null = null
  private drag: string | null = null
  private dpos: [number, number] = [0, 0]
  private hint: string[] | null = null
  private state: 'play' | 'win' | 'over' = 'play'
  private shake = 0
  private spark = 0
  private result: [number, number] | null = null
  private quit = false
  private restart = false
  private msg: [string, MsgKind] = ['', '']

  constructor(
    ctx: CanvasRenderingContext2D,
    levelId: number,
    progress: Progress,
    cb: EngineCallbacks
  ) {
    this.ctx = ctx
    this.levelId = levelId
    this.baseProgress = progress
    this.cb = cb
    if (typeof document !== 'undefined') {
      this.bg = makeBackground()
    }
    this.resetState()
  }

  /** (Re)initialise the mutable game state for the current level. */
  private resetState() {
    this.S = { ...this.baseProgress, stars: { ...this.baseProgress.stars } }
    this.L = getLevel(this.levelId)
    this.B = build(this.L)
    this.ids = new Set(this.B.items.map((o) => o.id))
    this.maxLives = 3 + (this.S.gloves ? 1 : 0)
    this.lives = this.maxLives
    this.fl = this.L.fault?.map(([a, b]) => wireKey(a, b)) ?? []
    this.w = [...this.fl]
    this.on = true
    this.mist = 0
    this.t0 = performance.now()
    this.tfin = 0
    this.lit.clear()
    this.pl.clear()
    this.sel = null
    this.drag = null
    this.dpos = [0, 0]
    this.hint = null
    this.state = 'play'
    this.shake = 0
    this.spark = 0
    this.result = null
    this.quit = false
    this.restart = false
    this.msg = ['', '']
    this.say(
      'Misi: ' +
        this.L.task +
        ' MCB masih menyala! Matikan dulu, lalu klik kotak putus-putus untuk memasang komponen, baru tarik kabelnya.' +
        (this.L.fault ? ' Ini instalasi lama: periksa panel dulu, mungkin ada kabel nyasar.' : '')
    )
  }

  // ---- messaging / timing ----
  private say(t: string, kind: MsgKind = '') {
    this.msg = [t, kind]
  }
  private elapsed(): number {
    return this.state !== 'play'
      ? this.tfin
      : Math.floor((performance.now() - this.t0) / 1000)
  }

  private hurt(t: string) {
    this.lives -= 1
    this.mist += 1
    this.spark = 25
    this.shake = 20
    this.sfx.zap()
    this.say(t, 'bad')
    if (this.lives <= 0) {
      this.state = 'over'
      this.tfin = Math.floor((performance.now() - this.t0) / 1000)
    }
  }

  private vis(tid: string): boolean {
    const o = tid.split('.')[0]
    return !(this.ids.has(o) && !this.pl.has(o))
  }

  private shock(what: string) {
    this.on = false
    this.lit.clear()
    this.sel = null
    this.hurt(`KESETRUM! MCB masih menyala. Matikan MCB dulu sebelum ${what}.`)
  }

  // ---- core logic ----
  private connect(a: string, b: string) {
    const T = this.B.T
    const k = wireKey(a, b)
    if (this.w.includes(k)) {
      this.say('Kabel itu sudah terpasang.')
      return
    }
    const isReq = this.B.req.some((r) => wireKey(r.a, r.b) === k)
    if (isReq) {
      this.w.push(k)
      this.hint = null
      this.sfx.ok()
      this.say('Sambungan benar. ' + explain(a, b), 'ok')
      return
    }
    const ka = T[a]?.[2]
    const kb = T[b]?.[2]
    const ks = [ka, kb].sort().join('')
    if (ks !== 'PP' && ks !== 'NN' && ks !== 'GG') {
      const names: Record<string, string> = {
        NP: 'Phase bertemu netral',
        GP: 'Phase menyentuh ground',
        GN: 'Netral bertemu ground',
      }
      this.hurt(`KORSLET! ${names[ks]}. Nyawa berkurang.`)
      return
    }
    const lamp = (a.startsWith('l') && a.endsWith('.L')) || (b.startsWith('l') && b.endsWith('.L'))
    const mcb = (a.startsWith('m') && a.endsWith('.out')) || (b.startsWith('m') && b.endsWith('.out'))
    this.mist += 1
    this.sfx.bad()
    this.say(
      lamp && mcb
        ? 'Salah! Kabel phase harus ke saklar dulu.'
        : mcb
          ? 'Salah! Beban ini harus memakai MCB jalurnya sendiri (pembagian beban).'
          : 'Salah! Ingat: phase > saklar > lampu, netral > bus N, stop kontak ambil phase dari MCB.',
      'bad'
    )
  }

  private computeLights() {
    this.lit.clear()
    const wSet = new Set(this.w)
    const items = new Map(this.B.items.map((o) => [o.id, o]))
    for (const o of this.B.items) {
      if (o.t === 'l') {
        const sw = items.get(o.sw!)!
        if (
          wSet.has(wireKey(`m${sw.m}.out`, `${sw.id}.in`)) &&
          wSet.has(wireKey(`${sw.id}.out`, `${o.id}.L`)) &&
          wSet.has(wireKey(`${o.id}.N`, 'N'))
        ) {
          this.lit.add(o.id)
        }
      } else if (o.t === 'o') {
        if (
          wSet.has(wireKey(`m${o.m}.out`, `${o.id}.L`)) &&
          wSet.has(wireKey(`${o.id}.N`, 'N')) &&
          (!this.L.g || wSet.has(wireKey(`${o.id}.G`, 'G')))
        ) {
          this.lit.add(o.id)
        }
      }
    }
  }

  private powered(): Set<string> {
    const T = this.B.T
    const adj: Record<string, Set<string>> = {}
    for (const k of this.w) {
      const [a, b] = k.split('|')
      ;(adj[a] ??= new Set()).add(b)
      ;(adj[b] ??= new Set()).add(a)
    }
    for (const o of this.B.items) {
      if (o.t === 's') {
        ;(adj[`${o.id}.in`] ??= new Set()).add(`${o.id}.out`)
        ;(adj[`${o.id}.out`] ??= new Set()).add(`${o.id}.in`)
      }
    }
    const seen = new Set<string>()
    for (const t of Object.keys(T)) {
      if (t.startsWith('m')) seen.add(t)
    }
    const stack = [...seen]
    while (stack.length) {
      const cur = stack.pop()!
      for (const nb of adj[cur] ?? []) {
        if (!seen.has(nb) && T[nb]?.[2] === 'P') {
          seen.add(nb)
          stack.push(nb)
        }
      }
    }
    return seen
  }

  private toggle() {
    if (this.state !== 'play') return
    if (this.on) {
      this.on = false
      this.lit.clear()
      this.say('MCB dimatikan. Aman untuk memasang kabel.', 'ok')
      return
    }
    const un = this.B.items.filter((o) => !this.pl.has(o.id)).map((o) => o.nm)
    if (un.length) {
      this.say(
        'Pasang dulu komponen: ' +
          un.slice(0, 3).join(', ') +
          (un.length > 3 ? ' dan lainnya' : '') +
          '.',
        'bad'
      )
      return
    }
    if (this.w.some((k) => this.fl.includes(k))) {
      this.hurt(
        'KORSLET! ELCB trip: ada kabel nyasar di instalasi lama. Telusuri kabel dari panel, lalu klik kabel yang salah untuk melepasnya.'
      )
      return
    }
    this.on = true
    this.hint = null
    this.computeLights()
    const missing = this.B.req.filter((r) => !this.w.includes(wireKey(r.a, r.b)))
    if (!missing.length) {
      this.win()
      return
    }
    this.mist += 1
    this.sfx.bad()
    this.say(
      (this.L.g ? 'ELCB trip! ' : '') +
        'Belum berfungsi: ' +
        missing
          .slice(0, 2)
          .map((r) => r.hint)
          .join('; ') +
        (missing.length > 2 ? ` (+${missing.length - 2} lagi)` : '') +
        '. Matikan MCB lalu lengkapi.',
      'bad'
    )
  }

  private win() {
    const t = Math.floor((performance.now() - this.t0) / 1000)
    const L = this.L
    const st = Math.max(
      1,
      3 - (this.mist >= 3 ? 1 : 0) - (t > L.par ? 1 : 0)
    )
    const reward = L.tut ? 50000 : st * 50000 * L.id
    const S: Progress = {
      ...this.baseProgress,
      stars: { ...this.baseProgress.stars },
    }
    S.money += reward
    if (L.tut) {
      S.tut = true
    } else {
      S.stars[String(L.id)] = Math.max(S.stars[String(L.id)] ?? 0, st)
      S.unlocked = Math.max(S.unlocked, Math.min(5, L.id + 1))
    }
    this.S = S
    this.state = 'win'
    this.tfin = t
    this.result = [st, reward]
    this.sfx.win()
    this.say('Semua lampu dan stop kontak menyala!', 'ok')
    this.cb.onWin?.(
      {
        stars: st,
        reward,
        timeSec: t,
        mistakes: this.mist,
        levelId: L.id,
      },
      S
    )
  }

  private tespen() {
    if (this.state !== 'play') return
    const un = this.B.items.find((o) => !this.pl.has(o.id))
    if (un) {
      this.hint = null
      this.say('Tespen: pasang dulu ' + un.nm + '.')
      return
    }
    const fk = this.w.find((k) => this.fl.includes(k))
    if (fk) {
      this.hint = fk.split('|')
      this.say(
        'Tespen: titik yang berkedip punya kabel yang tidak seharusnya ada. Klik kabelnya untuk melepas.'
      )
      return
    }
    const r = this.B.req.find((r) => !this.w.includes(wireKey(r.a, r.b)))
    if (!r) {
      this.say('Semua sambungan sudah terpasang.', 'ok')
      return
    }
    this.hint = [r.a, r.b]
    this.say('Tespen: ' + r.hint + '.')
  }

  private reset() {
    if (this.state === 'play') {
      this.w = this.w.filter((k) => this.fl.includes(k))
      this.lit.clear()
      this.hint = null
      this.say('Semua kabel pemasangan dicabut.')
    }
  }

  // ---- buttons ----
  private buttons(): { lab: string; r: Rect; fn: () => void }[] {
    const defs: [string, number, () => void][] = [
      [this.on ? 'MATIKAN MCB' : 'NYALAKAN MCB', 250, () => this.toggle()],
    ]
    if (this.S.tespen || this.L.tut) {
      defs.push(['Tespen', 110, () => this.tespen()])
    }
    defs.push(['Cabut kabel', 140, () => this.reset()])
    defs.push([
      'Suara: ' + (this.sfx.mute ? 'mati' : 'nyala'),
      130,
      () => {
        this.sfx.mute = !this.sfx.mute
      },
    ])
    defs.push(['Keluar', 100, () => {
      this.quit = true
    }])
    const out: { lab: string; r: Rect; fn: () => void }[] = []
    let x = 10
    for (const [lab, w, fn] of defs) {
      out.push({ lab, r: { x, y: 654, w, h: 38 }, fn })
      x += w + 10
    }
    return out
  }

  private overlayBtns(): { lab: string; r: Rect; fn: () => void }[] {
    const b = { x: 230, y: 170, w: 440, h: 380 }
    const lab = this.state === 'win' ? ['Ulangi', 'Selesai'] : ['Ulangi level', 'Keluar']
    return [
      {
        lab: lab[0],
        r: { x: b.x + 20, y: b.y + b.h - 60, w: 190, h: 44 },
        fn: () => {
          this.restart = true
        },
      },
      {
        lab: lab[1],
        r: { x: b.x + b.w - 210, y: b.y + b.h - 60, w: 190, h: 44 },
        fn: () => {
          this.quit = true
        },
      },
    ]
  }

  private termAt(x: number, y: number): string | null {
    let best: string | null = null
    let bd = 13
    for (const [tid, [tx, ty]] of Object.entries(this.B.T)) {
      const d = Math.hypot(tx - x, ty - y)
      if (this.vis(tid) && d < bd) {
        best = tid
        bd = d
      }
    }
    return best
  }

  // ---- input ----
  down(pos: [number, number]) {
    this.sfx.resume()
    const [px, py] = pos
    if (this.state !== 'play') {
      for (const { r, fn } of this.overlayBtns()) {
        if (rectHit(r, px, py)) fn()
      }
      return
    }
    for (const { r, fn } of this.buttons()) {
      if (rectHit(r, px, py)) return fn()
    }
    const x = px
    const y = py - OY
    if (y < 0 || y >= WH) return
    const tid = this.termAt(x, y)
    if (tid) {
      if (this.on) return this.shock('memasang kabel')
      if (this.sel && this.sel !== tid) {
        const a = this.sel
        this.sel = null
        return this.connect(a, tid)
      }
      this.drag = tid
      this.dpos = [x, y]
      return
    }
    for (const o of this.B.items) {
      if (!this.pl.has(o.id) && rectHit({ x: o.x, y: o.y, w: 96, h: 64 }, x, y)) {
        if (this.on) return this.shock('memasang komponen')
        this.pl.add(o.id)
        this.sfx.place()
        this.say('Komponen terpasang. Sekarang tarik kabelnya.', 'ok')
        return
      }
    }
    const T = this.B.T
    for (const k of [...this.w]) {
      const [a, b] = k.split('|')
      const pts = bezierCurve([T[a][0], T[a][1]], [T[b][0], T[b][1]])
      let hit = false
      for (let i = 0; i < 24; i++) {
        if (segDist([x, y], pts[i], pts[i + 1]) < 8) {
          hit = true
          break
        }
      }
      if (hit) {
        if (this.on) return this.shock('melepas kabel')
        this.w = this.w.filter((xk) => xk !== k)
        this.hint = null
        this.sfx.ok()
        this.say(
          this.fl.includes(k)
            ? 'Kabel nyasar berhasil dilepas. Instalasi jadi lebih aman!'
            : 'Kabel dilepas.',
          this.fl.includes(k) ? 'ok' : ''
        )
        return
      }
    }
  }

  move(pos: [number, number]) {
    this.mouse = pos
    if (this.drag) this.dpos = [pos[0], pos[1] - OY]
  }

  up(pos: [number, number]) {
    if (!this.drag || this.state !== 'play') {
      this.drag = null
      return
    }
    const f = this.drag
    this.drag = null
    const t = this.termAt(pos[0], pos[1] - OY)
    if (t && t !== f) {
      this.sel = null
      this.connect(f, t)
    } else if (t === f) {
      this.sel = this.sel === f ? null : f
    }
  }

  // ---- rendering ----
  private fillRect(r: Rect, c: C, radius?: number) {
    this.ctx.fillStyle = css(c)
    if (radius) {
      this.roundRectPath(r, radius)
      this.ctx.fill()
    } else {
      this.ctx.fillRect(r.x, r.y, r.w, r.h)
    }
  }
  private strokeRect(r: Rect, c: C, lw = 2, radius?: number) {
    this.ctx.strokeStyle = css(c)
    this.ctx.lineWidth = lw
    if (radius) {
      this.roundRectPath(r, radius)
      this.ctx.stroke()
    } else {
      this.ctx.strokeRect(r.x, r.y, r.w, r.h)
    }
  }
  private roundRectPath(r: Rect, radius: number) {
    const ctx = this.ctx
    ctx.beginPath()
    ctx.moveTo(r.x + radius, r.y)
    ctx.arcTo(r.x + r.w, r.y, r.x + r.w, r.y + r.h, radius)
    ctx.arcTo(r.x + r.w, r.y + r.h, r.x, r.y + r.h, radius)
    ctx.arcTo(r.x, r.y + r.h, r.x, r.y, radius)
    ctx.arcTo(r.x, r.y, r.x + r.w, r.y, radius)
    ctx.closePath()
  }
  private circle(cx: number, cy: number, r: number, c: C, fill = true, lw = 1) {
    const ctx = this.ctx
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    if (fill) {
      ctx.fillStyle = css(c)
      ctx.fill()
    } else {
      ctx.strokeStyle = css(c)
      ctx.lineWidth = lw
      ctx.stroke()
    }
  }
  private line(c: C, pts: [number, number][], lw: number) {
    const ctx = this.ctx
    ctx.strokeStyle = css(c)
    ctx.lineWidth = lw
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(pts[0][0], pts[0][1])
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1])
    ctx.stroke()
  }
  private text(t: string, x: number, y: number, font: string, c: C, anchor: 'l' | 'm' | 'r' = 'l') {
    const ctx = this.ctx
    ctx.font = font
    ctx.fillStyle = css(c)
    ctx.textBaseline = 'top'
    if (anchor === 'm') {
      const m = ctx.measureText(t)
      ctx.fillText(t, x - m.width / 2, y)
    } else if (anchor === 'r') {
      const m = ctx.measureText(t)
      ctx.fillText(t, x - m.width, y)
    } else {
      ctx.fillText(t, x, y)
    }
  }
  private wrapText(t: string, maxWidth: number, font: string): string[] {
    const ctx = this.ctx
    ctx.font = font
    const words = t.split(' ')
    const lines: string[] = []
    let cur = ''
    for (const wd of words) {
      const test = (cur + ' ' + wd).trim()
      if (ctx.measureText(test).width > maxWidth && cur) {
        lines.push(cur)
        cur = wd
      } else {
        cur = test
      }
    }
    if (cur) lines.push(cur)
    return lines
  }
  private glow(pos: [number, number], r: number, c: C, a = 100) {
    const ctx = this.ctx
    const g = ctx.createRadialGradient(pos[0], pos[1], 0, pos[0], pos[1], r)
    g.addColorStop(0, css(c, a / 255))
    g.addColorStop(1, css(c, 0))
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(pos[0], pos[1], r, 0, Math.PI * 2)
    ctx.fill()
  }
  private dashedRect(r: Rect, c: C) {
    const ctx = this.ctx
    ctx.strokeStyle = css(c)
    ctx.lineWidth = 2
    ctx.setLineDash([7, 5])
    ctx.strokeRect(r.x, r.y, r.w, r.h)
    ctx.setLineDash([])
  }
  private screw(x: number, y: number) {
    this.circle(x, y, 5, METAL_HI)
    this.circle(x, y, 5, METAL_LO, false, 1)
    const ctx = this.ctx
    ctx.strokeStyle = css(METAL_LO)
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(x - 3, y - 1)
    ctx.lineTo(x + 3, y + 1)
    ctx.stroke()
  }
  private star(cx: number, cy: number, r: number, on: boolean) {
    const pts: [number, number][] = []
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 === 0 ? r : r * 0.45
      const a = -Math.PI / 2 + (i * Math.PI) / 5
      pts.push([cx + rad * Math.cos(a), cy + rad * Math.sin(a)])
    }
    if (on) this.glow([cx, cy], Math.floor(r * 1.8), AMBER, 90)
    this.ctx.beginPath()
    this.ctx.moveTo(pts[0][0], pts[0][1])
    for (let i = 1; i < pts.length; i++) this.ctx.lineTo(pts[i][0], pts[i][1])
    this.ctx.closePath()
    this.ctx.fillStyle = css(on ? AMBER : [50, 70, 66])
    this.ctx.fill()
  }

  private drawItem(o: (typeof this.B.items)[number]) {
    const ctx = this.ctx
    const x = Math.round(o.x)
    const y = Math.round(o.y)
    if (!this.pl.has(o.id)) {
      this.dashedRect({ x, y, w: 96, h: 64 }, [150, 200, 185])
      this.text('+ ' + o.nm, x + 48, y + 24, '11px monospace', [150, 200, 185], 'm')
      return
    }
    this.fillRect({ x, y, w: 96, h: 64 }, [20, 38, 44], 10)
    this.strokeRect({ x, y, w: 96, h: 64 }, [70, 120, 130], 2, 10)
    this.text(o.nm, x + 48, y + 69, '11px monospace', [170, 215, 200], 'm')
    const cx = x + 60
    const cy = y + 32
    const lit = this.lit.has(o.id)
    if (o.t === 'l') {
      if (lit) this.glow([cx, cy], 40, [255, 214, 80], 120)
      this.circle(cx, cy - 2, 14, lit ? [255, 232, 130] : [52, 66, 70])
      this.circle(cx, cy - 2, 14, lit ? [240, 160, 20] : [140, 160, 160], false, 2)
      this.line(
        lit ? [255, 120, 0] : [140, 160, 160],
        [
          [cx - 5, cy + 6],
          [cx - 3, cy - 3],
          [cx, cy + 2],
          [cx + 3, cy - 3],
          [cx + 5, cy + 6],
        ],
        2
      )
      this.fillRect({ x: cx - 7, y: cy + 12, w: 14, h: 8 }, METAL_HI, 2)
    } else if (o.t === 's') {
      this.fillRect({ x: cx - 15, y: cy - 18, w: 30, h: 36 }, [205, 214, 218], 5)
      this.fillRect({ x: cx - 8, y: cy - 11, w: 16, h: 22 }, METAL_LO, 3)
      this.fillRect({ x: cx - 8, y: cy - 11, w: 16, h: 11 }, METAL_HI, 3)
    } else {
      this.fillRect({ x: cx - 17, y: cy - 17, w: 34, h: 34 }, [205, 214, 218], 7)
      for (const dx of [-6, 6]) this.circle(cx + dx, cy - 2, 3, METAL_LO)
      if (this.L.g) this.fillRect({ x: cx - 5, y: cy + 7, w: 10, h: 4 }, COL.G, 2)
      if (lit) this.glow([cx + 13, cy - 21], 10, LEDG, 160)
      this.circle(cx + 13, cy - 21, 4, lit ? LEDG : [60, 80, 76])
    }
    for (const [tid, [tx, ty]] of Object.entries(this.B.T)) {
      if (tid.startsWith(o.id + '.')) {
        const n = tid.split('.')[1]
        const lab: Record<string, string> = {
          L: 'L',
          N: 'N',
          G: 'G',
          in: 'masuk',
          out: 'keluar',
        }[n]
        if (n === 'out') this.text(lab, tx - 9, ty - 6, '11px monospace', [150, 200, 185], 'r')
        else this.text(lab, tx + 9, ty - 6, '11px monospace', [150, 200, 185])
      }
    }
  }

  private drawHud() {
    const ctx = this.ctx
    const L = this.L
    this.fillRect({ x: 0, y: 0, w: W, h: 46 }, DARK)
    ctx.strokeStyle = css(CYAN)
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(0, 45)
    ctx.lineTo(W, 45)
    ctx.stroke()
    this.text(L.tut ? 'LATIHAN' : `LEVEL ${L.id}`, 12, 12, 'bold 18px monospace', AMBER)
    for (let i = 0; i < this.maxLives; i++) {
      const c: [number, number] = [200 + i * 26, 23]
      if (i < this.lives) this.glow(c, 14, LEDG, 120)
      this.circle(c[0], c[1], 8, i < this.lives ? LEDG : [60, 36, 40])
      this.circle(c[0], c[1], 8, [10, 40, 30], false, 1)
    }
    const e = this.elapsed()
    this.fillRect({ x: 320, y: 8, w: 96, h: 30 }, [2, 10, 8], 4)
    this.strokeRect({ x: 320, y: 8, w: 96, h: 30 }, EDGE, 1, 4)
    this.text(
      `${String(Math.floor(e / 60)).padStart(2, '0')}:${String(e % 60).padStart(2, '0')}`,
      368,
      10,
      'bold 22px monospace',
      LEDG,
      'm'
    )
    this.fillRect({ x: 428, y: 8, w: 112, h: 30 }, [10, 4, 6], 4)
    this.strokeRect({ x: 428, y: 8, w: 112, h: 30 }, [110, 30, 40], 1, 4)
    this.text(`ERR ${String(this.mist).padStart(2, '0')}`, 484, 10, 'bold 22px monospace', LEDR, 'm')
    this.text((L.client ?? 'SEKOLAH TEKNISI').toUpperCase(), W - 12, 15, 'bold 14px monospace', MUT, 'r')

    const [t, kind] = this.msg
    this.fillRect({ x: 10, y: 50, w: 880, h: 38 }, DARK, 6)
    const led: C = kind === 'bad' ? LEDR : kind === 'ok' ? LEDG : AMBER
    this.strokeRect({ x: 10, y: 50, w: 880, h: 38 }, kind === 'bad' ? [110, 30, 40] : EDGE, 1, 6)
    this.glow([22, 69], 9, led, 150)
    this.circle(22, 69, 4, led)
    const wrapW = 840
    const words = t.split(' ')
    const lines: string[] = []
    let cur = ''
    for (const wd of words) {
      const test = (cur + ' ' + wd).trim()
      if (ctx.measureText(test).width > wrapW && cur) {
        lines.push(cur)
        cur = wd
      } else {
        cur = test
      }
    }
    lines.push(cur)
    ctx.font = '11px monospace'
    for (let i = 0; i < Math.min(3, lines.length); i++) {
      this.text(
        lines[i],
        36,
        51 + i * 12,
        '11px monospace',
        kind === 'bad' ? [255, 150, 165] : kind === 'ok' ? [150, 255, 190] : INK
      )
    }

    this.fillRect({ x: 0, y: 648, w: W, h: 52 }, DARK)
    ctx.strokeStyle = css(EDGE)
    ctx.beginPath()
    ctx.moveTo(0, 648)
    ctx.lineTo(W, 648)
    ctx.stroke()
    for (const { lab, r } of this.buttons()) {
      const first = lab.endsWith('MCB')
      const hov = rectHit(r, this.mouse[0], this.mouse[1])
      if (first) {
        this.fillRect(r, this.on ? [150, 30, 44] : [16, 110, 60], 8)
        this.strokeRect(r, this.on ? LEDR : LEDG, 2, 8)
      } else {
        this.fillRect(r, hov ? [22, 50, 44] : [12, 30, 26], 8)
        this.strokeRect(r, hov ? CYAN : EDGE, 2, 8)
      }
      this.text(lab, r.x + r.w / 2, r.y + 10, 'bold 14px monospace', INK, 'm')
    }
  }

  private drawOverlay() {
    const ctx = this.ctx
    ctx.fillStyle = 'rgba(2,8,8,0.78)'
    ctx.fillRect(0, 0, W, H)
    const b = { x: 230, y: 170, w: 440, h: 380 }
    const win = this.state === 'win'
    this.fillRect(b, [8, 24, 22], 14)
    this.strokeRect(b, win ? LEDG : LEDR, 3, 14)
    if (win) {
      const tut = this.L.tut
      this.text(
        tut ? 'LULUS SEKOLAH TEKNISI' : 'ORDERAN SELESAI',
        b.x + b.w / 2,
        b.y + 18,
        'bold 18px monospace',
        LEDG,
        'm'
      )
      let y = b.y + 60
      if (!tut) {
        for (let i = 0; i < 3; i++) {
          this.star(b.x + b.w / 2 - 50 + i * 50, y + 22, 22, i < this.result![0])
        }
        y += 58
      }
      const e = this.tfin
      this.text(
        `Waktu ${Math.floor(e / 60)}:${String(e % 60).padStart(2, '0')} | ${this.mist} kesalahan`,
        b.x + b.w / 2,
        y,
        'bold 14px monospace',
        INK,
        'm'
      )
      this.text(
        `Bayaran ${rupiah(this.result![1])}`,
        b.x + b.w / 2,
        y + 20,
        'bold 14px monospace',
        AMBER,
        'm'
      )
      y += 52
      ctx.font = '12px monospace'
      for (const item of LESSON[this.L.id]) {
        const lines = this.wrapText(item, 390, '12px monospace')
        for (let j = 0; j < lines.length; j++) {
          this.text((j === 0 ? '> ' : '  ') + lines[j], b.x + 24, y, '12px monospace', MUT)
          y += 16
        }
        y += 4
      }
    } else {
      this.text('SISTEM PADAM: GAME OVER', b.x + b.w / 2, b.y + 20, 'bold 18px monospace', LEDR, 'm')
      const msg =
        'Nyawa habis. Teknisi sungguhan juga selalu berhenti dan memeriksa ulang sebelum lanjut.'
      this.text(msg, b.x + b.w / 2, b.y + 80, '14px monospace', MUT, 'm')
    }
    for (const { lab, r } of this.overlayBtns()) {
      const hov = rectHit(r, this.mouse[0], this.mouse[1])
      this.fillRect(r, hov ? AMBER : [200, 142, 0], 8)
      this.text(lab, r.x + r.w / 2, r.y + 12, 'bold 14px monospace', [26, 18, 0], 'm')
    }
  }

  private draw() {
    const ctx = this.ctx
    ctx.fillStyle = css(DARK)
    ctx.fillRect(0, 0, W, H)
    if (!this.bg) return
    // draw background + playfield into an offscreen copy then blit
    const ws = document.createElement('canvas')
    ws.width = W
    ws.height = WH
    const wctx = ws.getContext('2d')!
    wctx.drawImage(this.bg, 0, 0)
    const T = this.B.T
    const L = this.L
    const now = performance.now() / 1000
    // Save original ctx functions usage: we draw on wctx for the playfield.
    const saveCtx = this.ctx
    // Temporarily render playfield items on wctx by swapping.
    ;(this as { ctx: CanvasRenderingContext2D }).ctx = wctx
    // panel distribusi
    this.fillRect({ x: 10, y: 14, w: 186, h: 532 }, METAL, 12)
    this.strokeRect({ x: 10, y: 14, w: 186, h: 532 }, METAL_HI, 2, 12)
    for (const [sx, sy] of [[22, 26], [184, 26], [22, 534], [184, 534]] as [number, number][]) {
      this.screw(sx, sy)
    }
    this.text('PANEL DISTRIBUSI', 103, 24, 'bold 12px monospace', AMBER, 'm')
    for (let i = 0; i < L.mcb.length; i++) {
      const y = 90 + i * 90
      this.fillRect({ x: 26, y, w: 140, h: 60 }, [226, 232, 236], 6)
      this.strokeRect({ x: 26, y, w: 140, h: 60 }, METAL_LO, 2, 6)
      this.fillRect({ x: 34, y: y + 8, w: 20, h: 44 }, METAL_LO, 4)
      const ly = this.on ? y + 10 : y + 30
      this.fillRect({ x: 36, y: ly, w: 16, h: 20 }, this.on ? LEDG : LEDR, 3)
      this.text(L.mcb[i], 62, y + 10, '11px monospace', [20, 30, 36])
      this.text(
        this.on ? 'ON' : 'OFF',
        62,
        y + 34,
        'bold 12px monospace',
        this.on ? [20, 120, 60] : [190, 30, 50]
      )
    }
    this.fillRect({ x: 26, y: 404, w: 170, h: 12 }, COL.N, 3)
    wctx.strokeStyle = css(LIGHT.N)
    wctx.lineWidth = 1
    wctx.beginPath()
    wctx.moveTo(28, 407)
    wctx.lineTo(194, 407)
    wctx.stroke()
    this.text('BUS NETRAL (N)', 26, 386, '11px monospace', LIGHT.N)
    if (L.g) {
      for (let i = 0; i < 170; i += 20) {
        this.fillRect(
          { x: 26 + i, y: 474, w: 20, h: 12 },
          Math.floor(i / 20) % 2 === 0 ? COL.G : [230, 190, 0]
        )
      }
      this.text('BUS GROUND', 26, 456, '11px monospace', LIGHT.G)
    }
    const bh = this.B.bh
    for (let r = 0; r < L.rooms.length; r++) {
      const y = Math.floor(14 + r * bh)
      wctx.fillStyle = 'rgba(0,0,0,0.31)'
      this.roundRectPath({ x: 236, y, w: 658, h: Math.floor(bh - 8) }, 12)
      wctx.fill()
      this.strokeRect({ x: 236, y, w: 658, h: Math.floor(bh - 8) }, [90, 150, 135], 2, 12)
      this.text(L.rooms[r].toUpperCase(), 250, y + 8, '11px monospace', [150, 210, 190])
    }
    for (const o of this.B.items) this.drawItem(o)

    const seen = this.on ? this.powered() : new Set<string>()
    for (const k of this.w) {
      const [a, b] = k.split('|')
      const kind = T[a][2]
      const pts = bezierCurve([T[a][0], T[a][1]], [T[b][0], T[b][1]])
      this.line([0, 0, 0], pts, 8)
      this.line(COL[kind], pts, 5)
      // highlight (offset by -1 y)
      this.line(
        LIGHT[kind],
        pts.map(([px, py]) => [px, py - 1] as [number, number]),
        1
      )
      let hot = false
      if (this.on && kind === 'P') hot = seen.has(a) && seen.has(b)
      else if (this.on && kind === 'N') {
        const other = a === 'N' ? b : a
        hot = other.split('.')[0] !== 'N' && this.lit.has(other.split('.')[0])
      }
      if (hot) {
        for (let j = 0; j < 4; j++) {
          const idx = Math.floor(((now * 0.9 + j / 4) % 1) * 24)
          const [px, py] = pts[idx]
          this.glow([Math.floor(px), Math.floor(py)], 9, [255, 240, 130], 170)
        }
      }
    }
    if (this.drag) {
      wctx.strokeStyle = css(CYAN)
      wctx.lineWidth = 3
      wctx.beginPath()
      wctx.moveTo(T[this.drag][0], T[this.drag][1])
      wctx.lineTo(this.dpos[0], this.dpos[1])
      wctx.stroke()
    }
    const pulse = 2 * Math.sin(now * 9)
    for (const [tid, [tx, ty, k]] of Object.entries(T)) {
      if (!this.vis(tid)) continue
      this.circle(tx, ty, 10, GOLD)
      this.circle(tx, ty, 10, [40, 34, 10], false, 1)
      this.circle(tx, ty, 6, COL[k])
      this.circle(tx - 2, ty - 2, 2, LIGHT[k])
      if (this.sel === tid || (this.hint && this.hint.includes(tid))) {
        this.circle(tx, ty, Math.floor(15 + pulse), CYAN, false, 3)
      }
    }
    if (this.spark > 0) {
      this.glow([470, 330], 130, [255, 212, 59], 110)
      wctx.fillStyle = css([255, 244, 170])
      wctx.beginPath()
      wctx.moveTo(470, 190)
      wctx.lineTo(390, 340)
      wctx.lineTo(448, 340)
      wctx.lineTo(415, 470)
      wctx.lineTo(530, 290)
      wctx.lineTo(472, 290)
      wctx.closePath()
      wctx.fill()
      this.spark -= 1
    }
    ;(this as { ctx: CanvasRenderingContext2D }).ctx = saveCtx
    let ox = 0
    if (this.shake > 0) {
      ox = Math.floor(this.shake / 3) % 2 ? 8 : -8
      this.shake -= 1
    }
    saveCtx.drawImage(ws, ox, OY)
    this.drawHud()
    if (this.state !== 'play') this.drawOverlay()
  }

  // ---- loop ----
  start() {
    if (this.running) return
    this.running = true
    const loop = () => {
      if (this.quit) {
        this.running = false
        this.cb.onQuit?.()
        return
      }
      if (this.restart) {
        this.restart = false
        // Re-init the game state for the same level (keeps the RAF loop running).
        this.resetState()
      }
      this.draw()
      if (this.running) this.rafId = requestAnimationFrame(loop)
    }
    this.rafId = requestAnimationFrame(loop)
  }

  stop() {
    this.running = false
    if (this.rafId !== null) cancelAnimationFrame(this.rafId)
    this.rafId = null
  }
}
