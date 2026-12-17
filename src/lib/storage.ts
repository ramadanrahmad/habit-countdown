import { SCHEMA_VERSION, type AppData } from '../types'
import { addDays, todayKey } from './date'
import { parseAppData } from './backup'

export const STORAGE_KEY = 'habit-countdown:v1'
const CORRUPT_KEY = 'habit-countdown:corrupt-backup'

export function uid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

export function emptyData(): AppData {
  return { schemaVersion: SCHEMA_VERSION, countdowns: [], habits: [], logs: {}, settings: { theme: 'dark' } }
}

/** Data awal saat pertama kali dibuka (localStorage kosong). */
export function starterData(today = todayKey()): AppData {
  return {
    schemaVersion: SCHEMA_VERSION,
    countdowns: [
      {
        id: uid(),
        title: 'Selesaikan Proyek Pertama',
        startDate: addDays(today, -15),
        deadline: addDays(today, 45),
        pinned: true,
      },
    ],
    habits: [
      { id: uid(), name: 'Olahraga', type: 'boolean', steps: [], createdDate: today, archivedAt: null },
      { id: uid(), name: 'Bangun Pagi', type: 'boolean', steps: [], createdDate: today, archivedAt: null },
      {
        id: uid(),
        name: 'Sholat 5 Waktu',
        type: 'multi',
        steps: ['Subuh', 'Dzuhur', 'Ashar', 'Maghrib', 'Isya'],
        createdDate: today,
        archivedAt: null,
      },
    ],
    logs: {},
    settings: { theme: 'dark' },
  }
}

/** Muat dari localStorage. Jika kosong → starter data. Jika rusak → simpan salinan mentah & mulai dari starter. */
export function loadData(): AppData {
  let raw: string | null = null
  try {
    raw = localStorage.getItem(STORAGE_KEY)
  } catch {
    return starterData()
  }
  if (raw === null) return starterData()
  try {
    const parsed = parseAppData(JSON.parse(raw))
    if (parsed.ok) return parsed.data
  } catch {
    /* jatuh ke penanganan data rusak */
  }
  try {
    localStorage.setItem(CORRUPT_KEY, raw)
  } catch {
    /* abaikan */
  }
  return starterData()
}

export function serialize(data: AppData): string {
  return JSON.stringify(data)
}

/** Simpan ke localStorage. Mengembalikan false jika gagal (mis. kuota penuh / mode privat). */
export function saveData(data: AppData): boolean {
  try {
    const next = serialize(data)
    if (localStorage.getItem(STORAGE_KEY) !== next) localStorage.setItem(STORAGE_KEY, next)
    return true
  } catch {
    return false
  }
}
