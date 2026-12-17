import type { Countdown, DateKey } from '../types'
import { diffDays } from './date'

export interface CountdownInfo {
  /** Sisa hari kalender; negatif jika sudah lewat. */
  daysLeft: number
  /** 0..100 */
  percent: number
  status: 'upcoming' | 'today' | 'overdue' | 'notStarted'
  label: string
  sublabel: string
}

export function countdownInfo(c: Pick<Countdown, 'startDate' | 'deadline'>, today: DateKey): CountdownInfo {
  const daysLeft = diffDays(today, c.deadline)
  const total = diffDays(c.startDate, c.deadline)
  const elapsed = diffDays(c.startDate, today)

  let percent: number
  if (total <= 0) percent = today >= c.deadline ? 100 : 0
  else percent = Math.min(100, Math.max(0, Math.round((elapsed / total) * 100)))

  if (daysLeft < 0) {
    return {
      daysLeft,
      percent: 100,
      status: 'overdue',
      label: `Lewat ${Math.abs(daysLeft)} Hari`,
      sublabel: 'Tenggat sudah terlewati',
    }
  }
  if (daysLeft === 0) {
    return { daysLeft, percent: 100, status: 'today', label: 'Hari Ini!', sublabel: 'Hari terakhir tenggat waktu' }
  }
  const notStarted = elapsed < 0
  return {
    daysLeft,
    percent,
    status: notStarted ? 'notStarted' : 'upcoming',
    label: `${daysLeft} Hari Lagi`,
    sublabel: notStarted ? `Dimulai ${-elapsed} hari lagi` : `${percent}% waktu telah berlalu`,
  }
}
