import { useEffect, useState } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import BottomNav, { type Route } from './components/BottomNav'
import { useToast } from './components/Toast'
import TodayPage from './pages/TodayPage'
import StatsPage from './pages/StatsPage'
import SettingsPage from './pages/SettingsPage'

const ROUTES: Route[] = ['today', 'stats', 'settings']

function routeFromHash(): Route {
  const h = window.location.hash.replace(/^#\/?/, '')
  return (ROUTES as string[]).includes(h) ? (h as Route) : 'today'
}

export default function App() {
  const [route, setRoute] = useState<Route>(routeFromHash)
  const toast = useToast()

  // Hash routing: tombol Back/deep link tetap berfungsi tanpa router eksternal.
  useEffect(() => {
    const onHash = () => setRoute(routeFromHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useRegisterSW({
    onOfflineReady() {
      toast('Siap dipakai offline.', 'info')
    },
  })

  const navigate = (r: Route) => {
    if (r === route) return
    window.location.hash = `/${r}`
    window.scrollTo({ top: 0 })
  }

  return (
    <div className="mx-auto min-h-dvh w-full max-w-[480px] bg-slate-50 shadow-2xl shadow-slate-900/10 dark:bg-slate-950 dark:shadow-black/50 sm:border-x sm:border-slate-200 sm:dark:border-slate-900">
      <main
        key={route}
        className="animate-rise px-4 pb-[calc(6.5rem+env(safe-area-inset-bottom))] pt-[max(1.5rem,env(safe-area-inset-top))]"
      >
        {route === 'today' && <TodayPage onNavigate={navigate} />}
        {route === 'stats' && <StatsPage />}
        {route === 'settings' && <SettingsPage />}
      </main>
      <BottomNav route={route} onNavigate={navigate} />
    </div>
  )
}
