import type { Habit, LogEntry, Logs, DateKey, AppData } from '../types'
import { addDays, dateRange } from './date'

/** Indeks langkah valid yang tercatat (menyaring indeks di luar jumlah langkah saat ini). */
export function validEntry(habit: Habit, entry: LogEntry | undefined): number[] {
  if (!entry) return []
  const max = habit.type === 'multi' ? habit.steps.length : 1
  return Array.from(new Set(entry.filter((i) => Number.isInteger(i) && i >= 0 && i < max)))
}

export function habitFraction(habit: Habit, entry: LogEntry | undefined): number {
  const n = validEntry(habit, entry).length
  const total = habit.type === 'multi' ? habit.steps.length : 1
  return total === 0 ? 0 : n / total
}

export function habitDone(habit: Habit, entry: LogEntry | undefined): boolean {
  return habitFraction(habit, entry) >= 1
}

/** Apakah kebiasaan ini dihitung pada tanggal tertentu (dalam statistik). */
export function appliesOn(habit: Habit, date: DateKey, logs: Logs): boolean {
  const hasLog = (logs[date]?.[habit.id]?.length ?? 0) > 0
  if (habit.archivedAt && date >= habit.archivedAt && !hasLog) return false
  if (date < habit.createdDate && !hasLog) return false
  return true
}

export interface DayItem {
  habit: Habit
  fraction: number
  done: boolean
  steps: number[]
}

export interface DayStats {
  date: DateKey
  items: DayItem[]
  /** 0..100, null jika tidak ada kebiasaan yang berlaku pada hari itu */
  percent: number | null
}

export function dayStats(data: Pick<AppData, 'habits' | 'logs'>, date: DateKey): DayStats {
  const items: DayItem[] = data.habits
    .filter((h) => appliesOn(h, date, data.logs))
    .map((habit) => {
      const entry = data.logs[date]?.[habit.id]
      return {
        habit,
        fraction: habitFraction(habit, entry),
        done: habitDone(habit, entry),
        steps: validEntry(habit, entry),
      }
    })
  if (items.length === 0) return { date, items, percent: null }
  const sum = items.reduce((acc, i) => acc + i.fraction, 0)
  return { date, items, percent: Math.round((sum / items.length) * 100) }
}

export interface HabitSummary {
  habit: Habit
  doneDays: number
  totalDays: number
  percent: number
  streak: number
}

/** Streak saat ini: hari berturut-turut selesai penuh, berakhir hari ini (atau kemarin jika hari ini belum selesai). */
export function currentStreak(habit: Habit, logs: Logs, today: DateKey): number {
  let cursor = today
  if (!habitDone(habit, logs[today]?.[habit.id])) cursor = addDays(today, -1)
  let streak = 0
  // batas aman 5 tahun
  for (let i = 0; i < 1830; i++) {
    if (!appliesOn(habit, cursor, logs)) break
    if (!habitDone(habit, logs[cursor]?.[habit.id])) break
    streak++
    cursor = addDays(cursor, -1)
  }
  return streak
}

export function habitSummary(
  data: Pick<AppData, 'logs'>,
  habit: Habit,
  from: DateKey,
  to: DateKey,
): HabitSummary {
  let doneDays = 0
  let totalDays = 0
  for (const d of dateRange(from, to)) {
    if (!appliesOn(habit, d, data.logs)) continue
    totalDays++
    if (habitDone(habit, data.logs[d]?.[habit.id])) doneDays++
  }
  return {
    habit,
    doneDays,
    totalDays,
    percent: totalDays === 0 ? 0 : Math.round((doneDays / totalDays) * 100),
    streak: currentStreak(habit, data.logs, to),
  }
}

/** Level warna heatmap 0..4 (null = tidak ada data) */
export function heatLevel(percent: number | null): 0 | 1 | 2 | 3 | 4 | null {
  if (percent === null) return null
  if (percent <= 0) return 0
  if (percent <= 25) return 1
  if (percent <= 50) return 2
  if (percent < 100) return 3
  return 4
}

export function periodRange(days: 7 | 30, today: DateKey): { from: DateKey; to: DateKey } {
  return { from: addDays(today, -(days - 1)), to: today }
}
