import { createContext, useContext, useEffect, useReducer, useRef, type Dispatch, type ReactNode } from 'react'
import type { AppData, Countdown, DateKey, Habit, Theme } from '../types'
import { emptyData, loadData, saveData, serialize, STORAGE_KEY } from '../lib/storage'
import { parseAppData } from '../lib/backup'
import { useToday } from '../hooks/useToday'
import { useToast } from '../components/Toast'

export type Action =
  | { type: 'countdown/upsert'; countdown: Countdown }
  | { type: 'countdown/delete'; id: string }
  | { type: 'countdown/pin'; id: string; pinned: boolean }
  | { type: 'habit/upsert'; habit: Habit }
  | { type: 'habit/delete'; id: string }
  | { type: 'habit/archive'; id: string; archived: boolean; today: DateKey }
  | { type: 'habit/move'; id: string; dir: -1 | 1 }
  | { type: 'habit/toggle'; id: string; date: DateKey; step?: number }
  | { type: 'settings/theme'; theme: Theme }
  | { type: 'data/replace'; data: AppData }
  | { type: 'data/reset' }

function reducer(state: AppData, action: Action): AppData {
  switch (action.type) {
    case 'countdown/upsert': {
      const c = action.countdown
      const exists = state.countdowns.some((x) => x.id === c.id)
      let list = exists ? state.countdowns.map((x) => (x.id === c.id ? c : x)) : [...state.countdowns, c]
      if (c.pinned) list = list.map((x) => (x.id === c.id ? x : { ...x, pinned: false }))
      return { ...state, countdowns: list }
    }
    case 'countdown/delete':
      return { ...state, countdowns: state.countdowns.filter((c) => c.id !== action.id) }
    case 'countdown/pin':
      return {
        ...state,
        countdowns: state.countdowns.map((c) =>
          c.id === action.id ? { ...c, pinned: action.pinned } : action.pinned ? { ...c, pinned: false } : c,
        ),
      }
    case 'habit/upsert': {
      const h = action.habit
      const exists = state.habits.some((x) => x.id === h.id)
      return { ...state, habits: exists ? state.habits.map((x) => (x.id === h.id ? h : x)) : [...state.habits, h] }
    }
    case 'habit/delete': {
      const logs: AppData['logs'] = {}
      for (const [date, perHabit] of Object.entries(state.logs)) {
        const { [action.id]: _removed, ...rest } = perHabit
        void _removed
        if (Object.keys(rest).length) logs[date] = rest
      }
      return { ...state, habits: state.habits.filter((h) => h.id !== action.id), logs }
    }
    case 'habit/archive':
      return {
        ...state,
        habits: state.habits.map((h) =>
          h.id === action.id ? { ...h, archivedAt: action.archived ? action.today : null } : h,
        ),
      }
    case 'habit/move': {
      // Pindah di antara kebiasaan dengan status arsip yang sama agar urutan terasa wajar.
      const idx = state.habits.findIndex((h) => h.id === action.id)
      if (idx < 0) return state
      const archived = state.habits[idx].archivedAt !== null
      let j = idx + action.dir
      while (j >= 0 && j < state.habits.length && (state.habits[j].archivedAt !== null) !== archived) j += action.dir
      if (j < 0 || j >= state.habits.length) return state
      const habits = [...state.habits]
      ;[habits[idx], habits[j]] = [habits[j], habits[idx]]
      return { ...state, habits }
    }
    case 'habit/toggle': {
      const habit = state.habits.find((h) => h.id === action.id)
      if (!habit) return state
      const day = { ...(state.logs[action.date] ?? {}) }
      const current = day[habit.id] ?? []
      const index = habit.type === 'multi' ? (action.step ?? 0) : 0
      const next = current.includes(index) ? current.filter((i) => i !== index) : [...current, index].sort((a, b) => a - b)
      if (next.length) day[habit.id] = next
      else delete day[habit.id]
      const logs = { ...state.logs }
      if (Object.keys(day).length) logs[action.date] = day
      else delete logs[action.date]
      return { ...state, logs }
    }
    case 'settings/theme':
      return { ...state, settings: { ...state.settings, theme: action.theme } }
    case 'data/replace':
      return action.data
    case 'data/reset':
      return { ...emptyData(), settings: state.settings }
  }
}

interface AppContextValue {
  data: AppData
  dispatch: Dispatch<Action>
  /** Tanggal lokal hari ini; otomatis berganti pukul 00.00. */
  today: DateKey
}

const AppContext = createContext<AppContextValue | null>(null)

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp harus dipakai di dalam AppProvider')
  return ctx
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [data, dispatch] = useReducer(reducer, undefined, loadData)
  const today = useToday()
  const toast = useToast()
  const failedRef = useRef(false)

  // Persist setiap perubahan ke localStorage.
  useEffect(() => {
    const ok = saveData(data)
    if (!ok && !failedRef.current) {
      failedRef.current = true
      toast('Gagal menyimpan ke penyimpanan browser. Ekspor backup agar data tidak hilang.', 'error')
    }
    if (ok) failedRef.current = false
  }, [data, toast])

  // Tema: kelas "dark" pada <html> + theme-color untuk status bar PWA.
  useEffect(() => {
    const dark = data.settings.theme === 'dark'
    document.documentElement.classList.toggle('dark', dark)
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light'
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0b1120' : '#f8fafc')
  }, [data.settings.theme])

  // Sinkron antar tab.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY || e.newValue === null || e.newValue === serialize(data)) return
      try {
        const parsed = parseAppData(JSON.parse(e.newValue))
        if (parsed.ok) dispatch({ type: 'data/replace', data: parsed.data })
      } catch {
        /* abaikan */
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [data])

  return <AppContext.Provider value={{ data, dispatch, today }}>{children}</AppContext.Provider>
}
