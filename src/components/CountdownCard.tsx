import { Pin } from 'lucide-react'
import type { Countdown, DateKey } from '../types'
import { countdownInfo } from '../lib/countdown'
import { formatShort } from '../lib/date'
import ProgressBar from './ProgressBar'

const GRADIENTS = {
  upcoming: 'from-indigo-600 via-indigo-600 to-violet-700',
  notStarted: 'from-slate-600 via-slate-600 to-slate-700',
  today: 'from-amber-700 via-amber-700 to-orange-800',
  overdue: 'from-rose-600 via-rose-600 to-red-700',
} as const

/** Kartu utama (countdown yang di-pin) di bagian atas halaman Hari Ini. */
export function CountdownHero({ countdown, today }: { countdown: Countdown; today: DateKey }) {
  const info = countdownInfo(countdown, today)
  return (
    <section
      aria-label={`Countdown utama: ${countdown.title}`}
      className={`relative overflow-hidden rounded-[2rem] bg-gradient-to-br ${GRADIENTS[info.status]} p-5 text-white shadow-lg shadow-indigo-900/20 dark:shadow-black/40`}
    >
      <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10" />
      <div aria-hidden className="pointer-events-none absolute -bottom-16 -left-8 h-40 w-40 rounded-full bg-white/5" />
      <div className="relative">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white/85">
          <Pin className="h-3.5 w-3.5" aria-hidden />
          Target Utama
        </div>
        <h2 className="mt-1.5 break-words text-lg font-semibold leading-snug text-white/95">{countdown.title}</h2>
        <p className="mt-3 text-4xl font-extrabold tracking-tight" aria-live="polite">
          {info.label}
        </p>
        <div className="mt-4">
          <ProgressBar
            percent={info.percent}
            label={`Progres waktu ${countdown.title}`}
            fillClass="bg-white"
            trackClass="bg-white/25"
          />
          <div className="mt-2 flex items-center justify-between text-xs font-medium text-white/85">
            <span>{info.sublabel}</span>
            <span className="tabular-nums">{info.percent}%</span>
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between border-t border-white/20 pt-3 text-xs text-white/85">
          <span>Mulai {formatShort(countdown.startDate)}</span>
          <span>Tenggat {formatShort(countdown.deadline)}</span>
        </div>
      </div>
    </section>
  )
}

const BAR_TONE = {
  upcoming: 'bg-indigo-500',
  notStarted: 'bg-slate-400',
  today: 'bg-amber-500',
  overdue: 'bg-rose-500',
} as const

/** Ringkasan satu countdown untuk daftar di Pengaturan. */
export function CountdownSummary({ countdown, today }: { countdown: Countdown; today: DateKey }) {
  const info = countdownInfo(countdown, today)
  return (
    <div className="min-w-0 flex-1">
      <div className="flex items-center gap-1.5">
        {countdown.pinned && <Pin className="h-3.5 w-3.5 shrink-0 text-indigo-500" aria-label="Target utama" />}
        <p className="truncate text-sm font-semibold">{countdown.title}</p>
      </div>
      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
        {info.label} · Tenggat {formatShort(countdown.deadline)}
      </p>
      <div className="mt-2">
        <ProgressBar percent={info.percent} label={`Progres ${countdown.title}`} fillClass={BAR_TONE[info.status]} />
      </div>
    </div>
  )
}
