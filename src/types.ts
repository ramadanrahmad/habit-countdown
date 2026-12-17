export type Theme = 'dark' | 'light'
export type HabitType = 'boolean' | 'multi'

/** Tanggal lokal dengan format YYYY-MM-DD */
export type DateKey = string

export interface Countdown {
  id: string
  title: string
  startDate: DateKey
  deadline: DateKey
  pinned: boolean
}

export interface Habit {
  id: string
  name: string
  type: HabitType
  /** Label sub-indikator. Kosong untuk tipe boolean. */
  steps: string[]
  /** Tanggal pembuatan; hari sebelumnya tidak dihitung dalam statistik. */
  createdDate: DateKey
  /** Tanggal diarsipkan; null = aktif. */
  archivedAt: DateKey | null
}

/**
 * Daftar indeks langkah yang selesai pada satu hari.
 * Tipe boolean memakai `[0]` jika selesai; tipe multi memakai indeks sub-indikator.
 */
export type LogEntry = number[]

/** logs[tanggal][idKebiasaan] = indeks langkah yang selesai */
export type Logs = Record<DateKey, Record<string, LogEntry>>

export interface Settings {
  theme: Theme
}

export const SCHEMA_VERSION = 1

export interface AppData {
  schemaVersion: typeof SCHEMA_VERSION
  countdowns: Countdown[]
  habits: Habit[]
  logs: Logs
  settings: Settings
}

export interface BackupFile extends AppData {
  app: 'habit-countdown'
  exportedAt: string
}
