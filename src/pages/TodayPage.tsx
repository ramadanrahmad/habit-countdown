import { useMemo } from 'react'
import { PartyPopper, Plus, Target } from 'lucide-react'
import { useApp } from '../store/AppContext'
import { formatLong } from '../lib/date'
import { currentStreak, habitDone } from '../lib/stats'
import { CountdownHero, CountdownSummary } from '../components/CountdownCard'
import HabitCard from '../components/HabitCard'
import ProgressBar from '../components/ProgressBar'
import type { Route } from '../components/BottomNav'

export default function TodayPage({ onNavigate }: { onNavigate: (r: Route) => void }) {
  const { data, dispatch, today } = useApp()
  const pinned = data.countdowns.find((c) => c.pinned)
  const otherCountdowns = useMemo(
    () =>
      data.countdowns
        .filter((c) => !c.pinned)
        .sort((a, b) => a.deadline.localeCompare(b.deadline)),
    [data.countdowns],
  )
  const active = useMemo(() => data.habits.filter((h) => h.archivedAt === null), [data.habits])
  const todayLog = data.logs[today]

  const doneCount = active.filter((h) => habitDone(h, todayLog?.[h.id])).length
  const percent = active.length ? Math.round((doneCount / active.length) * 100) : 0
  const allDone = active.length > 0 && doneCount === active.length

  return (
    <div className="space-y-6">
      <header className="px-1">
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{formatLong(today)}</p>
        <h1 className="text-2xl font-extrabold tracking-tight">Hari Ini</h1>
      </header>

      {pinned ? (
        <CountdownHero countdown={pinned} today={today} />
      ) : (
        <button
          type="button"
          onClick={() => onNavigate('settings')}
          className="flex w-full items-center gap-4 rounded-[2rem] border-2 border-dashed border-slate-300 p-5 text-left transition hover:border-indigo-400 dark:border-slate-700 dark:hover:border-indigo-500"
        >
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
            <Target className="h-6 w-6" aria-hidden />
          </span>
          <span>
            <span className="block font-semibold">Belum ada target utama</span>
            <span className="block text-sm text-slate-500 dark:text-slate-400">
              Buat atau pin sebuah countdown di Pengaturan agar tampil di sini.
            </span>
          </span>
        </button>
      )}

      {otherCountdowns.length > 0 && (
        <section aria-labelledby="other-targets-title">
          <div className="mb-2 flex items-center justify-between px-1">
            <h2 id="other-targets-title" className="section-title !mb-0 !px-0">
              Target Lainnya
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
            >
              Kelola
            </button>
          </div>
          <ul className="space-y-2.5">
            {otherCountdowns.map((c) => (
              <li key={c.id} className="card flex items-center p-3.5">
                <CountdownSummary countdown={c} today={today} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="habits-title">
        <div className="mb-3 flex items-end justify-between px-1">
          <h2 id="habits-title" className="text-lg font-bold">Kebiasaan</h2>
          {active.length > 0 && (
            <span className="text-sm font-semibold tabular-nums text-slate-500 dark:text-slate-400">
              {doneCount}/{active.length} selesai
            </span>
          )}
        </div>

        {active.length > 0 && (
          <div className="mb-4 px-1">
            <ProgressBar percent={percent} label="Progres kebiasaan hari ini" />
          </div>
        )}

        {allDone && (
          <div className="mb-3 flex animate-rise items-center gap-3 rounded-2xl bg-emerald-100 px-4 py-3 text-sm font-semibold text-emerald-900 dark:bg-emerald-500/15 dark:text-emerald-200">
            <PartyPopper className="h-5 w-5 shrink-0" aria-hidden />
            Semua kebiasaan hari ini selesai. Kerja bagus!
          </div>
        )}

        {active.length === 0 ? (
          <div className="card flex flex-col items-center gap-3 px-6 py-10 text-center">
            <p className="font-semibold">Belum ada kebiasaan aktif</p>
            <p className="text-sm text-slate-500 dark:text-slate-400">Tambahkan kebiasaan pertamamu di Pengaturan.</p>
            <button type="button" className="btn-primary" onClick={() => onNavigate('settings')}>
              <Plus className="h-4 w-4" aria-hidden /> Tambah Kebiasaan
            </button>
          </div>
        ) : (
          <ul className="space-y-3">
            {active.map((habit) => (
              <li key={habit.id}>
                <HabitCard
                  habit={habit}
                  entry={todayLog?.[habit.id]}
                  streak={currentStreak(habit, data.logs, today)}
                  onToggle={(step) => dispatch({ type: 'habit/toggle', id: habit.id, date: today, step })}
                />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
