import { useEffect, useState } from 'react'
import { msUntilNextMidnight, todayKey } from '../lib/date'

/**
 * Tanggal lokal hari ini (YYYY-MM-DD). Otomatis berganti tepat pukul 00.00
 * dan dicek ulang saat aplikasi kembali ke foreground (timer bisa tertunda di HP).
 */
export function useToday(): string {
  const [today, setToday] = useState(todayKey)

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    const sync = () => setToday((prev) => {
      const now = todayKey()
      return now === prev ? prev : now
    })
    const schedule = () => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        sync()
        schedule()
      }, msUntilNextMidnight() + 250)
    }
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        sync()
        schedule()
      }
    }
    schedule()
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', onVisible)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', onVisible)
    }
  }, [])

  return today
}
