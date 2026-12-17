import type { DateKey } from '../types'
import { heatLevel, type DayStats } from '../lib/stats'
import { weekdayMon0, weekdayShort, formatDayMonth } from '../lib/date'

const LEVEL_CLASS = {
  empty: 'border border-dashed border-slate-300 text-slate-400 dark:border-slate-700 dark:text-slate-500',
  0: 'bg-slate-200/90 text-slate-600 dark:bg-slate-800/90 dark:text-slate-400',
  1: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200 dark:ring-1 dark:ring-inset dark:ring-emerald-800/80',
  2: 'bg-emerald-300 text-emerald-950 dark:bg-emerald-800 dark:text-emerald-100',
  3: 'bg-emerald-500 text-emerald-950 dark:bg-emerald-500 dark:text-emerald-950',
  4: 'bg-emerald-700 text-white dark:bg-emerald-300 dark:text-emerald-950',
} as const

const LEGEND = [
  'bg-slate-200/90 dark:bg-slate-800/90',
  'bg-emerald-100 dark:bg-emerald-950 dark:ring-1 dark:ring-inset dark:ring-emerald-800/80',
  'bg-emerald-300 dark:bg-emerald-800',
  'bg-emerald-500 dark:bg-emerald-500',
  'bg-emerald-700 dark:bg-emerald-300',
]

const WEEK_HEAD = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']

interface HeatmapProps {
  days: DayStats[]
  mode: 7 | 30
  selected: DateKey
  today: DateKey
  onSelect: (d: DateKey) => void
}

export default function Heatmap({ days, mode, selected, today, onSelect }: HeatmapProps) {
  const lead = mode === 30 ? weekdayMon0(days[0].date) : 0
  const cells: (DayStats | null)[] = [...Array<null>(lead).fill(null), ...days]
  while (cells.length % 7 !== 0) cells.push(null)

  const heads = mode === 7 ? days.map((d) => weekdayShort(d.date).slice(0, 3)) : WEEK_HEAD

  return (
    <div>
      <div className="grid grid-cols-7 gap-1.5 sm:gap-2" role="group" aria-label={`Heatmap ${mode} hari terakhir`}>
        {heads.map((h, i) => (
          <div key={i} className="pb-0.5 text-center text-[11px] font-semibold capitalize text-slate-500 dark:text-slate-400">
            {h}
          </div>
        ))}
        {cells.map((cell, i) => {
          if (!cell) return <div key={`pad-${i}`} aria-hidden />
          const level = heatLevel(cell.percent)
          const isSelected = cell.date === selected
          const dayNum = Number(cell.date.slice(8))
          const pctText = cell.percent === null ? 'tidak ada data' : `${cell.percent}%`
          return (
            <button
                key={cell.date}
                type="button"
                aria-label={`${formatDayMonth(cell.date)}: ${pctText}`}
                aria-pressed={isSelected}
                onClick={() => onSelect(cell.date)}
                className={`relative flex aspect-square min-h-[40px] flex-col items-center justify-center rounded-xl text-xs font-bold transition active:scale-90 ${
                  LEVEL_CLASS[level === null ? 'empty' : level]
                } ${isSelected ? 'ring-2 ring-slate-900 ring-offset-2 ring-offset-white dark:ring-white dark:ring-offset-slate-900' : ''}`}
              >
                <span className="tabular-nums leading-none">{dayNum}</span>
                {mode === 7 && cell.percent !== null && (
                  <span className="mt-0.5 text-[10px] font-semibold leading-none tabular-nums opacity-80">{cell.percent}%</span>
                )}
                {cell.date === today && (
                  <span aria-hidden className="absolute bottom-1 h-1 w-1 rounded-full bg-current opacity-70" />
                )}
            </button>
          )
        })}
      </div>

      <div className="mt-4 flex items-center justify-end gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
        <span>Sedikit</span>
        {([0, 1, 2, 3, 4] as const).map((l) => (
          <span key={l} aria-hidden className={`h-3.5 w-3.5 rounded-[5px] ${LEGEND[l]}`} />
        ))}
        <span>Banyak</span>
      </div>
    </div>
  )
}
