interface ProgressBarProps {
  percent: number
  /** Kelas Tailwind untuk warna isi */
  fillClass?: string
  trackClass?: string
  label: string
}

export default function ProgressBar({
  percent,
  fillClass = 'bg-emerald-500',
  trackClass = 'bg-slate-200 dark:bg-slate-800',
  label,
}: ProgressBarProps) {
  const p = Math.min(100, Math.max(0, percent))
  return (
    <div
      className={`h-2.5 w-full overflow-hidden rounded-full ${trackClass}`}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={p}
    >
      <div
        className={`h-full rounded-full transition-[width] duration-700 ease-out ${fillClass}`}
        style={{ width: `${p}%` }}
      />
    </div>
  )
}
