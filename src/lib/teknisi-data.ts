/**
 * Teknisi Simulator — data layer.
 * Ported from data.py: levels, terminal/component layout builder, helpers.
 * Used by both the dashboard and the canvas game.
 */

export type ItemType = 's' | 'l' | 'o' // saklar, lampu, stop kontak
export type WireKind = 'P' | 'N' | 'G' // phase, netral, ground

export interface ItemTuple {
  t: ItemType
  id: string
  room: number
  mcb: number
  sw?: string
  label?: string
}

export interface Level {
  id: number
  tut?: boolean
  rooms: string[]
  mcb: string[]
  par: number
  task: string
  learn: string
  items: ItemTuple[]
  client?: string
  ava?: string
  chat?: string[]
  g?: boolean
  fault?: [string, string][]
}

export interface BuiltItem {
  t: ItemType
  id: string
  x: number
  y: number
  nm: string
  m: number
  sw?: string
}

/** Terminal id -> [x, y, kind] */
export type Terminals = Record<string, [number, number, WireKind]>

export interface Requirement {
  a: string
  b: string
  hint: string
}

export interface Built {
  T: Terminals
  req: Requirement[]
  items: BuiltItem[]
  bh: number
}

export interface Progress {
  unlocked: number
  stars: Record<string, number>
  money: number
  tut: boolean
  gloves: boolean
  tespen: boolean
  quiz_bonus?: boolean
}

export const KIND_NAME: Record<ItemType, string> = {
  s: 'Saklar',
  l: 'Lampu',
  o: 'Stop Kontak',
}

export const RANKS = [
  'Teknisi Magang',
  'Teknisi Junior',
  'Teknisi Madya',
  'Teknisi Utama',
  'Teknisi Senior',
  'Teknisi Master',
]

export const DEFAULT_PROGRESS: Progress = {
  unlocked: 1,
  stars: {},
  money: 0,
  tut: false,
  gloves: false,
  tespen: false,
}

export const LEVELS: Level[] = [
  {
    id: 0,
    tut: true,
    rooms: ['Ruang Latihan'],
    mcb: ['MCB'],
    par: 150,
    task: 'Pasang 1 lampu dengan saklar.',
    learn: '',
    items: [
      { t: 's', id: 's1', room: 0, mcb: 0 },
      { t: 'l', id: 'l1', room: 0, mcb: 0, sw: 's1' },
    ],
  },
  {
    id: 1,
    client: 'Ibu Ani',
    ava: '👩',
    rooms: ['Lantai 2', 'Lantai 1'],
    mcb: ['MCB Utama'],
    par: 240,
    chat: [
      'Halo dek, tolong pasangin listrik rumah 2 tingkat saya ya. Yang simpel aja 🙏',
      'Butuh 1 MCB utama, 2 lampu tiap lantai, 2 stop kontak dan 2 saklar.',
    ],
    task: 'Pasang 1 MCB utama, 4 lampu (2 per lantai), 2 saklar, 2 stop kontak.',
    learn:
      'Rangkaian seri (saklar–lampu) dan paralel (lampu–lampu), beda kabel phase dan netral.',
    items: [
      { t: 's', id: 's2', room: 0, mcb: 0 },
      { t: 'l', id: 'l3', room: 0, mcb: 0, sw: 's2' },
      { t: 'l', id: 'l4', room: 0, mcb: 0, sw: 's2' },
      { t: 'o', id: 'o2', room: 0, mcb: 0 },
      { t: 's', id: 's1', room: 1, mcb: 0 },
      { t: 'l', id: 'l1', room: 1, mcb: 0, sw: 's1' },
      { t: 'l', id: 'l2', room: 1, mcb: 0, sw: 's1' },
      { t: 'o', id: 'o1', room: 1, mcb: 0 },
    ],
  },
  {
    id: 2,
    client: 'Pak Budi',
    ava: '👨',
    rooms: ['Ruang Tamu & Kamar', 'Dapur'],
    mcb: ['MCB 1 - Lampu', 'MCB 2 - Dapur'],
    par: 200,
    chat: [
      'Dek, rumah saya sering jeglek 😩',
      'Tolong diperbaiki dan tambah instalasi dapur: kulkas sama rice cooker ya.',
    ],
    task:
      'Pisahkan beban: MCB 1 untuk lampu, MCB 2 untuk stop kontak kulkas dan rice cooker.',
    learn:
      'Pembagian beban, fungsi MCB, dan kenapa listrik jeglek kalau semua beban dijadikan satu.',
    items: [
      { t: 's', id: 's1', room: 0, mcb: 0 },
      { t: 'l', id: 'l1', room: 0, mcb: 0, sw: 's1' },
      { t: 'l', id: 'l2', room: 0, mcb: 0, sw: 's1' },
      { t: 'o', id: 'o1', room: 1, mcb: 1, label: 'Kulkas' },
      { t: 'o', id: 'o2', room: 1, mcb: 1, label: 'Rice Cooker' },
    ],
  },
  {
    id: 3,
    client: 'Kak Sinta',
    ava: '👩‍🦰',
    rooms: [
      'Jalur 1 - Lampu hias (saklar ganda)',
      'Jalur 2 - Meja charger',
      'Jalur 3 - Lampu gantung',
    ],
    mcb: ['Jalur 1', 'Jalur 2', 'Jalur 3'],
    par: 330,
    chat: [
      'Kak, kafe saya mau dibikin estetik ✨ ada lampu hias dan lampu gantung.',
      'Stop kontak buat charger yang banyak ya, jangan sampai jeglek!',
    ],
    task:
      'Pasang 3 jalur: lampu hias dengan saklar ganda, 4 titik stop kontak charger, dan lampu gantung.',
    learn:
      'Saklar ganda (satu panel, dua kelompok lampu) dan instalasi beban banyak per jalur.',
    items: [
      { t: 's', id: 's1', room: 0, mcb: 0 },
      { t: 's', id: 's2', room: 0, mcb: 0 },
      { t: 'l', id: 'l1', room: 0, mcb: 0, sw: 's1' },
      { t: 'l', id: 'l2', room: 0, mcb: 0, sw: 's1' },
      { t: 'l', id: 'l3', room: 0, mcb: 0, sw: 's2' },
      { t: 'o', id: 'o1', room: 1, mcb: 1, label: 'Charger 1' },
      { t: 'o', id: 'o2', room: 1, mcb: 1, label: 'Charger 2' },
      { t: 'o', id: 'o3', room: 1, mcb: 1, label: 'Charger 3' },
      { t: 'o', id: 'o4', room: 1, mcb: 1, label: 'Charger 4' },
      { t: 's', id: 's3', room: 2, mcb: 2 },
      { t: 'l', id: 'l4', room: 2, mcb: 2, sw: 's3', label: 'Lampu Gantung 1' },
      { t: 'l', id: 'l5', room: 2, mcb: 2, sw: 's3', label: 'Lampu Gantung 2' },
    ],
  },
  {
    id: 4,
    client: 'Pak RT',
    ava: '👴',
    g: true,
    fault: [['m0.out', 'N']],
    rooms: ['Aula', 'Ruang Panitia', 'Teras'],
    mcb: ['ELCB > MCB 1', 'ELCB > MCB 2'],
    par: 420,
    chat: [
      'Selamat siang, Pak RT di sini.',
      'Gedung Serbaguna harus aman: ada ground dan anti petir. Dicek semua jalurnya ya!',
    ],
    task:
      'Pasang instalasi lengkap lewat ELCB dengan ground di semua stop kontak, dan cari kabel nyasar dari instalasi lama.',
    learn:
      'Sistem grounding, ELCB, dan troubleshooting saat korslet atau ELCB trip.',
    items: [
      { t: 's', id: 's1', room: 0, mcb: 0 },
      { t: 'l', id: 'l1', room: 0, mcb: 0, sw: 's1' },
      { t: 'l', id: 'l2', room: 0, mcb: 0, sw: 's1' },
      { t: 'o', id: 'o1', room: 0, mcb: 0 },
      { t: 'o', id: 'o2', room: 0, mcb: 0 },
      { t: 's', id: 's2', room: 1, mcb: 1 },
      { t: 'l', id: 'l3', room: 1, mcb: 1, sw: 's2' },
      { t: 'o', id: 'o3', room: 1, mcb: 1 },
      { t: 's', id: 's3', room: 2, mcb: 1 },
      { t: 'l', id: 'l4', room: 2, mcb: 1, sw: 's3' },
    ],
  },
  {
    id: 5,
    client: 'Bu Rina',
    ava: '👵',
    g: true,
    fault: [['m1.out', 'G']],
    rooms: ['Toko Lantai 1', 'Gudang & Lantai 2'],
    mcb: ['ELCB > MCB Toko', 'ELCB > MCB Gudang'],
    par: 480,
    chat: [
      'Dek, ruko saya baru buka 🏪 listriknya harus rapi dan aman ya.',
      'Etalase butuh lampu terang, kasir butuh stop kontak, gudang juga. Semua harus di-ground!',
    ],
    task:
      'Ruko 2 lantai dengan 2 jalur ELCB, lampu satu saklar per area, dan ground di semua stop kontak.',
    learn:
      'Merancang instalasi lengkap: pembagian beban, saklar, dan grounding sekaligus.',
    items: [
      { t: 's', id: 's1', room: 0, mcb: 0 },
      { t: 'l', id: 'l1', room: 0, mcb: 0, sw: 's1' },
      { t: 'l', id: 'l2', room: 0, mcb: 0, sw: 's1' },
      { t: 'o', id: 'o1', room: 0, mcb: 0 },
      { t: 'o', id: 'o2', room: 0, mcb: 0 },
      { t: 's', id: 's2', room: 1, mcb: 1 },
      { t: 'l', id: 'l3', room: 1, mcb: 1, sw: 's2' },
      { t: 'l', id: 'l4', room: 1, mcb: 1, sw: 's2' },
      { t: 'o', id: 'o3', room: 1, mcb: 1 },
    ],
  },
]

export const LESSON: Record<number, string[]> = {
  0: [
    'Kabel phase (merah) selalu lewat saklar sebelum ke lampu.',
    'Netral (biru) kembali ke bus N.',
  ],
  1: [
    'Saklar dipasang seri dengan lampu, lampu-lampu disusun paralel.',
    'Phase dari MCB ke saklar, lalu ke lampu. Netral langsung ke bus N.',
  ],
  2: [
    'Beban dipisah per MCB supaya satu jalur tidak membuat semua padam.',
    'MCB memutus arus saat beban berlebih (itulah yang membuat jeglek).',
  ],
  3: [
    'Satu jalur bisa memegang banyak beban selama totalnya wajar.',
    'Saklar ganda mengendalikan dua kelompok lampu dari satu panel.',
  ],
  4: [
    'Ground menyalurkan arus bocor ke tanah sehingga tubuh tidak tersetrum.',
    'ELCB memutus listrik otomatis saat ada arus bocor.',
  ],
  5: [
    'Bagi jalur per area supaya satu gangguan tidak mematikan semuanya.',
    'Periksa ground dan ELCB di setiap stop kontak sebelum menyalakan.',
  ],
}

export const QUIZ: [string, string[], number][] = [
  ['Warna kabel netral pada game ini?', ['Merah', 'Biru', 'Kuning-hijau'], 1],
  [
    'Apa yang dilakukan pertama sebelum memasang kabel?',
    ['Matikan MCB', 'Pegang kabel telanjang', 'Langsung tarik kabel'],
    0,
  ],
  ['Phase bertemu netral tanpa beban disebut?', ['Seri', 'Paralel', 'Korslet'], 2],
  [
    'Fungsi kabel ground?',
    ['Menyalakan lampu', 'Menyalurkan arus bocor ke tanah', 'Menambah daya listrik'],
    1,
  ],
  [
    'Mengapa lampu dalam satu ruangan disusun paralel?',
    ['Satu lampu putus tidak mematikan yang lain', 'Agar kabel lebih sedikit', 'Agar arus makin kecil'],
    0,
  ],
]

export const SHOP: [keyof Progress | string, string, number, string][] = [
  ['gloves', '🧤 Sarung tangan isolasi', 100000, 'Tambah 1 nyawa di setiap level.'],
  ['tespen', '🔦 Tespen', 150000, 'Tombol petunjuk: menyorot sambungan atau kabel nyasar.'],
]

export function getLevel(id: number): Level {
  const l = LEVELS.find((x) => x.id === id)
  if (!l) throw new Error(`Level ${id} not found`)
  return l
}

/** Sort two terminal ids into a stable wire key. */
export function wireKey(a: string, b: string): string {
  return [a, b].sort().join('|')
}

export function rupiah(n: number): string {
  return 'Rp ' + n.toLocaleString('id-ID')
}

export function rankOf(s: Progress): string {
  const idx = Math.min(
    5,
    s.unlocked - 1 + (s.stars['5'] ? 1 : 0)
  )
  return RANKS[Math.max(0, idx)]
}

/**
 * Build terminal positions, mandatory connections, and component positions.
 * World coordinate space: 900 x 560 (matches the original Pygame layout).
 */
export function build(L: Level): Built {
  const T: Terminals = {}
  const req: Requirement[] = []
  const items: BuiltItem[] = []
  const n = L.rooms.length
  const bh = (560 - 28) / n

  for (let i = 0; i < L.mcb.length; i++) {
    T[`m${i}.out`] = [196, 120 + i * 90, 'P']
  }
  T['N'] = [196, 410, 'N']
  if (L.g) {
    T['G'] = [196, 480, 'G']
  }

  for (let r = 0; r < n; r++) {
    const row = L.items.filter((a) => a.room === r)
    const sp = 650 / Math.max(1, row.length)
    for (let i = 0; i < row.length; i++) {
      const a = row[i]
      const { t, id: iid, mcb: m, sw, label } = a
      const x = 240 + sp * (i + 0.5) - 48
      const y = 14 + r * bh + bh / 2 - 22
      const nm = label ?? `${KIND_NAME[t]} ${iid.slice(1)}`
      const o: BuiltItem = { t, id: iid, x, y, nm, m, sw }
      const P = (s: string, dx: number, dy: number, k: WireKind) => {
        T[`${iid}.${s}`] = [x + dx, y + dy, k]
      }
      if (t === 's') {
        P('in', 0, 32, 'P')
        P('out', 96, 32, 'P')
        req.push({ a: `m${m}.out`, b: `${iid}.in`, hint: `${nm} belum tersambung ke MCB` })
      } else if (t === 'l') {
        P('L', 0, 22, 'P')
        P('N', 0, 44, 'N')
        req.push({ a: `${sw}.out`, b: `${iid}.L`, hint: `${nm} belum dapat phase dari saklar` })
        req.push({ a: `${iid}.N`, b: 'N', hint: `${nm} belum tersambung ke netral` })
      } else {
        const g = L.g
        P('L', 0, g ? 15 : 22, 'P')
        P('N', 0, g ? 32 : 44, 'N')
        req.push({ a: `m${m}.out`, b: `${iid}.L`, hint: `${nm} belum dapat phase dari MCB` })
        req.push({ a: `${iid}.N`, b: 'N', hint: `${nm} belum tersambung ke netral` })
        if (g) {
          P('G', 0, 49, 'G')
          req.push({ a: `${iid}.G`, b: 'G', hint: `${nm} belum di-ground` })
        }
      }
      items.push(o)
    }
  }

  return { T, req, items, bh }
}
