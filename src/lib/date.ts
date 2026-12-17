import type { DateKey } from '../types'

const pad = (n: number) => String(n).padStart(2, '0')

/** Tanggal lokal perangkat sebagai YYYY-MM-DD (bukan UTC). */
export function toDateKey(d: Date): DateKey {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function todayKey(): DateKey {
  return toDateKey(new Date())
}

export function isValidDateKey(value: unknown): value is DateKey {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [y, m, d] = value.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d))
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d
}

function toUTC(key: DateKey): number {
  const [y, m, d] = key.split('-').map(Number)
  return Date.UTC(y, m - 1, d)
}

const DAY_MS = 86_400_000

/** Selisih hari kalender (b - a). Bebas masalah DST karena memakai UTC. */
export function diffDays(a: DateKey, b: DateKey): number {
  return Math.round((toUTC(b) - toUTC(a)) / DAY_MS)
}

export function addDays(key: DateKey, n: number): DateKey {
  const dt = new Date(toUTC(key) + n * DAY_MS)
  return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`
}

/** Daftar tanggal dari `from` sampai `to` (inklusif). */
export function dateRange(from: DateKey, to: DateKey): DateKey[] {
  const out: DateKey[] = []
  const total = diffDays(from, to)
  for (let i = 0; i <= total; i++) out.push(addDays(from, i))
  return out
}

/** 0 = Senin ... 6 = Minggu */
export function weekdayMon0(key: DateKey): number {
  const [y, m, d] = key.split('-').map(Number)
  return (new Date(y, m - 1, d).getDay() + 6) % 7
}

function toLocalDate(key: DateKey): Date {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function formatLong(key: DateKey): string {
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(toLocalDate(key))
}

export function formatShort(key: DateKey): string {
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(
    toLocalDate(key),
  )
}

export function formatDayMonth(key: DateKey): string {
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' }).format(toLocalDate(key))
}

export function weekdayShort(key: DateKey): string {
  return new Intl.DateTimeFormat('id-ID', { weekday: 'short' }).format(toLocalDate(key))
}

/** Milidetik sampai pukul 00.00 lokal berikutnya. */
export function msUntilNextMidnight(now = new Date()): number {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0)
  return Math.max(1000, next.getTime() - now.getTime())
}
