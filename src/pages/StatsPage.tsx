import { useMemo, useState } from 'react'
import { Check, Circle, Flame, Minus } from 'lucide-react'
import { useApp } from '../store/AppContext'
import { dateRange, formatLong } from '../lib/date'
import { dayStats, habitSummary, periodRange, type DayStats } from '../lib/stats'
import Heatmap from '../components/Heatmap'
import ProgressBar from '../components/ProgressBar'

type Period = 7 | 30

function DayDetail({ stats }: { stats: DayStats }) {
  return (
    <div className="mt-5 border-t border-slate-200 pt-4 dark:border-slate-800" aria-live="polite">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-sm font-bold capitalize">{formatLong(stats.date)}</h3>
        {stats.percent !== null && (
          <span className="text-sm font-bold tabular-nums text-emerald-700 dark:text-emerald-400">{stats.percent}%</span>
        )}
      </div>
      {stats.items.length === 0 ? (
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Tidak ada kebiasaan yang tercatat pada hari ini.</p>
      ) : (
        <ul className="mt-3 space-y-2.5">
          {stats.items.map(({ habit, done, fraction, steps }) => (
            <li key={habit.id} className="flex items-start gap-3">
              <span
                className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                  done
                    ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950'
                    : fraction > 0
                      ? 'bg-amber-200 text-amber-900 dark:bg-amber-500/20 dark:text-amber-300'
                      : 'bg-slate-200 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                }`}
              >
                {done ? (
                  <Check className="h-3.5 w-3.5" strokeWidth={3.2} aria-label="Selesai" />
                ) : fraction > 0 ? (
                  <Minus className="h-3.5 w-3.5" strokeWidth={3.2} aria-label="Sebagian" />
                ) : (
                  <Circle className="h-3 w-3" aria-label="Belum" />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className={`text-sm font-semibold ${done ? '' : 'text-slate-600 dark:text-slate-300'}`}>{habit.name}</p>
                {habit.type === 'multi' && (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {habit.steps.map((label, i) => {
                      const on = steps.includes(i)
                      return (
                        <span
                          key={i}
                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            on
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                              : 'bg-slate-100 text-slate-500 line-through dark:bg-slate-800 dark:text-slate-500'
                          }`}
                        >
                          {label}
                        </span>
                      )
                    })}
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default function StatsPage() {
  const { data, today } = useApp()
  const [period, setPeriod] = useState<Period>(7)
  const [selectedRaw, setSelected] = useState(today)

  const { from, to } = periodRange(period, today)
  const days = useMemo(() => dateRange(from, to).map((d) => dayStats(data, d)), [data, from, to])
  const selected = days.some((d) => d.date === selectedRaw) ? selectedRaw : today
  const selectedStats = days.find((d) => d.date === selected) ?? days[days.length - 1]

  const summaries = useMemo(
    () =>
      data.habits
        .map((h) => habitSummary(data, h, from, to))
        .filter((s) => s.totalDays > 0)
        .sort((a, b) => Number(a.habit.archivedAt !== null) - Number(b.habit.archivedAt !== null)),
    [data, from, to],
  )

  const withData = days.filter((d) => d.percent !== null)
  const avg = withData.length ? Math.round(withData.reduce((s, d) => s + (d.percent ?? 0), 0) / withData.length) : 0
  const perfect = withData.filter((d) => d.percent === 100).length

  return (
    <div className="space-y-6">
      <header className="px-1">
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Evaluasi konsistensi</p>
        <h1 className="text-2xl font-extrabold tracking-tight">Statistik</h1>
      </header>

      <div className="grid grid-cols-2 gap-1 rounded-2xl bg-slate-200/70 p-1 dark:bg-slate-900" role="group" aria-label="Periode">
        {([7, 30] as const).map((p) => (
          <button
            key={p}
            type="button"
            aria-pressed={period === p}
            onClick={() => setPeriod(p)}
            className={`min-h-[44px] rounded-xl text-sm font-semibold transition ${
              period === p
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            {p} Hari Terakhir
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="card p-4">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Rata-rata konsistensi</p>
          <p className="mt-1 text-3xl font-extrabold tabular-nums text-emerald-700 dark:text-emerald-400">{avg}%</p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Hari sempurna</p>
          <p className="mt-1 text-3xl font-extrabold tabular-nums">
            {perfect}
            <span className="text-base font-semibold text-slate-400"> / {withData.length}</span>
          </p>
        </div>
      </div>

      <section className="card p-4" aria-label="Kalender heatmap">
        <h2 className="mb-3 text-base font-bold">Kalender Heatmap</h2>
        <Heatmap days={days} mode={period} selected={selected} today={today} onSelect={setSelected} />
        <DayDetail stats={selectedStats} />
      </section>

      <section aria-labelledby="per-habit">
        <h2 id="per-habit" className="section-title">Ringkasan per Kebiasaan</h2>
        {summaries.length === 0 ? (
          <div className="card p-6 text-center text-sm text-slate-500 dark:text-slate-400">
            Belum ada kebiasaan pada periode ini.
          </div>
        ) : (
          <ul className="space-y-3">
            {summaries.map(({ habit, doneDays, totalDays, percent, streak }) => (
              <li key={habit.id} className="card p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="break-words font-semibold">
                      {habit.name}
                      {habit.archivedAt && (
                        <span className="ml-2 rounded-full bg-slate-200 px-2 py-0.5 align-middle text-[10px] font-bold uppercase text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                          Arsip
                        </span>
                      )}
                    </p>
                    <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                      {doneDays}/{totalDays} hari — <span className="font-semibold text-slate-700 dark:text-slate-200">{percent}%</span>
                    </p>
                  </div>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${
                      streak > 0
                        ? 'bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300'
                        : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    <Flame className="h-3.5 w-3.5" aria-hidden />
                    Streak {streak} hari
                  </span>
                </div>
                <div className="mt-3">
                  <ProgressBar percent={percent} label={`Konsistensi ${habit.name}`} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
