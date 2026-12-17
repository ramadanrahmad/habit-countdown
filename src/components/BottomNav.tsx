import { CalendarCheck, BarChart3, Settings, type LucideIcon } from 'lucide-react'

export type Route = 'today' | 'stats' | 'settings'

const ITEMS: { route: Route; label: string; Icon: LucideIcon }[] = [
  { route: 'today', label: 'Hari Ini', Icon: CalendarCheck },
  { route: 'stats', label: 'Statistik', Icon: BarChart3 },
  { route: 'settings', label: 'Pengaturan', Icon: Settings },
]

export default function BottomNav({ route, onNavigate }: { route: Route; onNavigate: (r: Route) => void }) {
  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed bottom-0 left-1/2 z-40 w-full max-w-[480px] -translate-x-1/2 border-t border-slate-200 bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/90"
    >
      <ul className="grid grid-cols-3">
        {ITEMS.map(({ route: r, label, Icon }) => {
          const active = r === route
          return (
            <li key={r}>
              <button
                type="button"
                onClick={() => onNavigate(r)}
                aria-current={active ? 'page' : undefined}
                className={`group flex min-h-[64px] w-full flex-col items-center justify-center gap-1 text-xs font-semibold transition-colors ${
                  active
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <span
                  className={`flex h-8 w-14 items-center justify-center rounded-full transition-colors ${
                    active ? 'bg-emerald-100 dark:bg-emerald-500/15' : 'bg-transparent'
                  }`}
                >
                  <Icon className="h-5 w-5" strokeWidth={active ? 2.4 : 2} aria-hidden />
                </span>
                {label}
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
