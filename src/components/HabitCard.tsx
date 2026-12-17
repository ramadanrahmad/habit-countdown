import { Check, Flame } from 'lucide-react'
import type { Habit, LogEntry } from '../types'
import { habitDone, validEntry } from '../lib/stats'

interface HabitCardProps {
  habit: Habit
  entry: LogEntry | undefined
  streak: number
  onToggle: (step?: number) => void
}

function StreakChip({ streak }: { streak: number }) {
  if (streak < 1) return null
  return (
    <span
      className="inline-flex shrink-0 items-center gap-1 rounded-full bg-orange-100 px-2 py-1 text-xs font-bold text-orange-700 dark:bg-orange-500/15 dark:text-orange-300"
      title={`Streak ${streak} hari berturut-turut`}
    >
      <Flame className="h-3.5 w-3.5" aria-hidden />
      <span className="tabular-nums">{streak}</span>
      <span className="sr-only">hari berturut-turut</span>
    </span>
  )
}

export default function HabitCard({ habit, entry, streak, onToggle }: HabitCardProps) {
  const done = habitDone(habit, entry)

  if (habit.type === 'boolean') {
    return (
      <button
        type="button"
        role="checkbox"
        aria-checked={done}
        onClick={() => onToggle()}
        className={`flex min-h-[72px] w-full items-center gap-4 rounded-3xl border p-3.5 pr-4 text-left transition-colors duration-300 active:scale-[0.99] ${
          done
            ? 'border-emerald-300 bg-emerald-50 dark:border-emerald-500/30 dark:bg-emerald-500/10'
            : 'border-slate-200/80 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
        }`}
      >
        <span
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 transition-colors duration-300 ${
            done
              ? 'border-emerald-600 bg-emerald-600 text-white dark:border-emerald-500 dark:bg-emerald-500 dark:text-slate-950'
              : 'border-slate-300 text-transparent dark:border-slate-600'
          }`}
        >
          <Check className={`h-7 w-7 ${done ? 'animate-pop' : ''}`} strokeWidth={3.2} aria-hidden />
        </span>
        <span
          className={`min-w-0 flex-1 break-words text-base font-semibold transition-colors ${
            done ? 'text-emerald-900 dark:text-emerald-100' : ''
          }`}
        >
          {habit.name}
        </span>
        <StreakChip streak={streak} />
      </button>
    )
  }

  const doneSteps = validEntry(habit, entry)
  const cols = Math.min(habit.steps.length, 5)
  return (
    <div
      role="group"
      aria-label={habit.name}
      className={`rounded-3xl border p-3.5 transition-colors duration-300 ${
        done
          ? 'border-emerald-300 bg-emerald-50 dark:border-emerald-500/30 dark:bg-emerald-500/10'
          : 'border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900'
      }`}
    >
      <div className="mb-3 flex items-center gap-3 px-0.5">
        <p className={`min-w-0 flex-1 break-words text-base font-semibold ${done ? 'text-emerald-900 dark:text-emerald-100' : ''}`}>
          {habit.name}
        </p>
        <StreakChip streak={streak} />
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-bold tabular-nums ${
            done
              ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950'
              : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
          }`}
          aria-label={`${doneSteps.length} dari ${habit.steps.length} selesai`}
        >
          {doneSteps.length}/{habit.steps.length}
        </span>
      </div>
      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {habit.steps.map((label, i) => {
          const on = doneSteps.includes(i)
          return (
            <button
              key={i}
              type="button"
              aria-pressed={on}
              onClick={() => onToggle(i)}
              className={`flex min-h-[56px] flex-col items-center justify-center gap-0.5 rounded-2xl border px-1 py-1.5 text-[11px] font-bold transition-colors duration-200 active:scale-95 ${
                on
                  ? 'border-emerald-600 bg-emerald-600 text-white dark:border-emerald-500 dark:bg-emerald-500 dark:text-slate-950'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300'
              }`}
            >
              <Check
                className={`h-4 w-4 ${on ? 'animate-pop' : 'opacity-30'}`}
                strokeWidth={3}
                aria-hidden
              />
              <span className="max-w-full truncate">{label}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
