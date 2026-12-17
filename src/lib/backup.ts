import {
  SCHEMA_VERSION,
  type AppData,
  type BackupFile,
  type Countdown,
  type Habit,
  type Logs,
  type Theme,
} from '../types'
import { isValidDateKey, todayKey } from './date'

export const LIMITS = {
  countdownTitle: 60,
  habitName: 40,
  stepLabel: 12,
  minSteps: 2,
  maxSteps: 10,
  maxFileBytes: 5 * 1024 * 1024,
} as const

export type ParseResult = { ok: true; data: AppData; exportedAt?: string } | { ok: false; error: string }

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

function fail(error: string): ParseResult {
  return { ok: false, error }
}

/**
 * Memvalidasi & menormalkan data (dari localStorage atau file backup).
 * Tidak pernah melempar error; mengembalikan pesan yang bisa ditampilkan ke pengguna.
 */
export function parseAppData(raw: unknown): ParseResult {
  if (!isObj(raw)) return fail('Isi file bukan objek JSON yang valid.')

  if (raw.schemaVersion === undefined) return fail('Field "schemaVersion" tidak ditemukan. Ini bukan file backup aplikasi.')
  if (typeof raw.schemaVersion !== 'number') return fail('Field "schemaVersion" harus berupa angka.')
  if (raw.schemaVersion > SCHEMA_VERSION)
    return fail(`File dibuat oleh versi aplikasi yang lebih baru (schemaVersion ${raw.schemaVersion}). Perbarui aplikasi terlebih dahulu.`)
  if (raw.schemaVersion !== SCHEMA_VERSION) return fail(`schemaVersion ${raw.schemaVersion} tidak didukung.`)

  for (const key of ['countdowns', 'habits'] as const) {
    if (!Array.isArray(raw[key])) return fail(`Field "${key}" harus berupa daftar (array).`)
  }
  if (!isObj(raw.logs)) return fail('Field "logs" harus berupa objek.')
  if (raw.settings !== undefined && !isObj(raw.settings)) return fail('Field "settings" harus berupa objek.')

  // --- countdowns ---
  const countdowns: Countdown[] = []
  const cIds = new Set<string>()
  for (const [i, item] of (raw.countdowns as unknown[]).entries()) {
    const at = `countdowns[${i}]`
    if (!isObj(item)) return fail(`${at} bukan objek.`)
    if (typeof item.id !== 'string' || !item.id) return fail(`${at}.id tidak valid.`)
    if (cIds.has(item.id)) return fail(`${at}.id duplikat: "${item.id}".`)
    cIds.add(item.id)
    if (typeof item.title !== 'string' || !item.title.trim()) return fail(`${at}.title wajib diisi.`)
    if (!isValidDateKey(item.startDate)) return fail(`${at}.startDate harus berformat YYYY-MM-DD.`)
    if (!isValidDateKey(item.deadline)) return fail(`${at}.deadline harus berformat YYYY-MM-DD.`)
    if (item.deadline < item.startDate) return fail(`${at}: deadline lebih awal dari tanggal mulai.`)
    if (item.pinned !== undefined && typeof item.pinned !== 'boolean') return fail(`${at}.pinned harus true/false.`)
    countdowns.push({
      id: item.id,
      title: item.title.trim().slice(0, LIMITS.countdownTitle),
      startDate: item.startDate,
      deadline: item.deadline,
      pinned: item.pinned === true,
    })
  }
  // Hanya satu countdown utama
  let pinnedSeen = false
  for (const c of countdowns) {
    if (c.pinned && pinnedSeen) c.pinned = false
    if (c.pinned) pinnedSeen = true
  }

  // --- habits ---
  const habits: Habit[] = []
  const hIds = new Set<string>()
  for (const [i, item] of (raw.habits as unknown[]).entries()) {
    const at = `habits[${i}]`
    if (!isObj(item)) return fail(`${at} bukan objek.`)
    if (typeof item.id !== 'string' || !item.id) return fail(`${at}.id tidak valid.`)
    if (hIds.has(item.id)) return fail(`${at}.id duplikat: "${item.id}".`)
    hIds.add(item.id)
    if (typeof item.name !== 'string' || !item.name.trim()) return fail(`${at}.name wajib diisi.`)
    if (item.type !== 'boolean' && item.type !== 'multi') return fail(`${at}.type harus "boolean" atau "multi".`)
    let steps: string[] = []
    if (item.type === 'multi') {
      if (!Array.isArray(item.steps) || item.steps.length < 1 || item.steps.length > 50)
        return fail(`${at}.steps harus berisi daftar sub-indikator.`)
      if (!item.steps.every((s) => typeof s === 'string' && s.trim()))
        return fail(`${at}.steps hanya boleh berisi teks tidak kosong.`)
      steps = (item.steps as string[]).map((s) => s.trim().slice(0, LIMITS.stepLabel))
    }
    if (!isValidDateKey(item.createdDate)) return fail(`${at}.createdDate harus berformat YYYY-MM-DD.`)
    if (item.archivedAt !== null && item.archivedAt !== undefined && !isValidDateKey(item.archivedAt))
      return fail(`${at}.archivedAt harus null atau berformat YYYY-MM-DD.`)
    habits.push({
      id: item.id,
      name: item.name.trim().slice(0, LIMITS.habitName),
      type: item.type,
      steps,
      createdDate: item.createdDate,
      archivedAt: (item.archivedAt as string | null | undefined) ?? null,
    })
  }

  // --- logs ---
  const logs: Logs = {}
  for (const [date, perHabit] of Object.entries(raw.logs)) {
    if (!isValidDateKey(date)) return fail(`logs: kunci tanggal "${date}" tidak valid (harus YYYY-MM-DD).`)
    if (!isObj(perHabit)) return fail(`logs["${date}"] harus berupa objek.`)
    for (const [habitId, entry] of Object.entries(perHabit)) {
      if (!Array.isArray(entry) || !entry.every((n) => Number.isInteger(n) && n >= 0 && n < 50))
        return fail(`logs["${date}"]["${habitId}"] harus berupa daftar indeks angka.`)
      if (!hIds.has(habitId) || entry.length === 0) continue // abaikan log yatim
      ;(logs[date] ??= {})[habitId] = Array.from(new Set(entry as number[])).sort((a, b) => a - b)
    }
  }

  const rawTheme = isObj(raw.settings) ? raw.settings.theme : undefined
  const theme: Theme = rawTheme === 'light' ? 'light' : 'dark'

  return {
    ok: true,
    data: { schemaVersion: SCHEMA_VERSION, countdowns, habits, logs, settings: { theme } },
    exportedAt: typeof raw.exportedAt === 'string' ? raw.exportedAt : undefined,
  }
}

/** Mengurai teks JSON mentah dari file yang diunggah. */
export function parseBackupText(text: string): ParseResult {
  let json: unknown
  try {
    json = JSON.parse(text)
  } catch {
    return fail('File bukan JSON yang valid (gagal dibaca).')
  }
  return parseAppData(json)
}

export function buildBackup(data: AppData, now = new Date()): BackupFile {
  return { app: 'habit-countdown', exportedAt: now.toISOString(), ...data }
}

export function backupFilename(date = todayKey()): string {
  return `habit-backup-${date}.json`
}

export function downloadBackup(data: AppData): string {
  const filename = backupFilename()
  const blob = new Blob([JSON.stringify(buildBackup(data), null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
  return filename
}

export function summarize(data: AppData) {
  return {
    countdowns: data.countdowns.length,
    habits: data.habits.length,
    logDays: Object.keys(data.logs).length,
  }
}
