import { describe, expect, it } from 'vitest'
import { addDays, diffDays, isValidDateKey, toDateKey } from './date'
import { countdownInfo } from './countdown'
import { buildBackup, parseAppData, parseBackupText } from './backup'
import { currentStreak, dayStats, habitSummary, heatLevel } from './stats'
import { starterData } from './storage'
import type { AppData, Habit } from '../types'

const TODAY = '2026-12-17'

describe('date', () => {
  it('formats local date keys', () => {
    expect(toDateKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
  })
  it('validates keys', () => {
    expect(isValidDateKey('2026-02-29')).toBe(false)
    expect(isValidDateKey('2028-02-29')).toBe(true)
    expect(isValidDateKey('2026-1-1')).toBe(false)
  })
  it('does day math across months/years', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(diffDays('2026-12-17', '2027-01-31')).toBe(45)
  })
})

describe('countdownInfo', () => {
  it('shows days left and percent elapsed', () => {
    const info = countdownInfo({ startDate: '2026-12-02', deadline: '2027-01-31' }, TODAY)
    expect(info.daysLeft).toBe(45)
    expect(info.label).toBe('45 Hari Lagi')
    expect(info.percent).toBe(25)
  })
  it('handles deadline today and overdue', () => {
    expect(countdownInfo({ startDate: '2026-12-01', deadline: TODAY }, TODAY).label).toBe('Hari Ini!')
    const o = countdownInfo({ startDate: '2026-12-01', deadline: '2026-12-14' }, TODAY)
    expect(o.status).toBe('overdue')
    expect(o.percent).toBe(100)
  })
  it('handles start == deadline', () => {
    expect(countdownInfo({ startDate: '2026-12-20', deadline: '2026-12-20' }, TODAY).percent).toBe(0)
  })
})

function sample(): AppData {
  const data = starterData(addDays(TODAY, -40))
  data.habits[0].createdDate = addDays(TODAY, -40)
  return data
}

describe('stats', () => {
  it('computes streak, skipping an unfinished today', () => {
    const data = sample()
    const h = data.habits[0]
    for (const n of [1, 2, 3]) data.logs[addDays(TODAY, -n)] = { [h.id]: [0] }
    expect(currentStreak(h, data.logs, TODAY)).toBe(3)
    data.logs[TODAY] = { [h.id]: [0] }
    expect(currentStreak(h, data.logs, TODAY)).toBe(4)
  })
  it('summarises a period', () => {
    const data = sample()
    const h = data.habits[0]
    for (let i = 0; i < 20; i++) data.logs[addDays(TODAY, -i)] = { [h.id]: [0] }
    const s = habitSummary(data, h, addDays(TODAY, -29), TODAY)
    expect(s.doneDays).toBe(20)
    expect(s.totalDays).toBe(30)
    expect(s.percent).toBe(67)
  })
  it('counts partial multi-step progress in day percent', () => {
    const data = sample()
    const multi = data.habits[2]
    data.logs[TODAY] = { [multi.id]: [0, 1, 2, 3, 4], [data.habits[0].id]: [0] }
    const day = dayStats(data, TODAY)
    expect(day.percent).toBe(67) // 2 dari 3 kebiasaan selesai penuh
    data.logs[TODAY] = { [multi.id]: [0, 1] }
    expect(dayStats(data, TODAY).percent).toBe(13) // 0.4 / 3
  })
  it('ignores days before habit creation', () => {
    const data = sample()
    const h: Habit = { ...data.habits[0], createdDate: addDays(TODAY, -2) }
    expect(habitSummary(data, h, addDays(TODAY, -29), TODAY).totalDays).toBe(3)
  })
  it('maps heat levels', () => {
    expect([null, 0, 10, 40, 80, 100].map(heatLevel)).toEqual([null, 0, 1, 2, 3, 4])
  })
})

describe('backup validation', () => {
  it('round-trips an export', () => {
    const data = sample()
    const parsed = parseBackupText(JSON.stringify(buildBackup(data)))
    expect(parsed.ok).toBe(true)
    if (parsed.ok) expect(parsed.data).toEqual(data)
  })
  it('rejects invalid input with a message', () => {
    expect(parseBackupText('bukan json').ok).toBe(false)
    expect(parseAppData([]).ok).toBe(false)
    expect(parseAppData({}).ok).toBe(false)
    expect(parseAppData({ schemaVersion: 2, countdowns: [], habits: [], logs: {} }).ok).toBe(false)
    expect(parseAppData({ schemaVersion: 1, countdowns: 'x', habits: [], logs: {} }).ok).toBe(false)
  })
  it('rejects bad dates and duplicate ids', () => {
    const base = sample()
    const bad = { ...base, countdowns: [{ ...base.countdowns[0], deadline: '2020-01-01' }] }
    expect(parseAppData(bad).ok).toBe(false)
    const dup = { ...base, habits: [base.habits[0], base.habits[0]] }
    expect(parseAppData(dup).ok).toBe(false)
  })
  it('drops orphan logs and keeps one pinned countdown', () => {
    const base = sample()
    const c2 = { ...base.countdowns[0], id: 'other' }
    const input = {
      ...base,
      countdowns: [base.countdowns[0], c2],
      logs: { [TODAY]: { ghost: [0], [base.habits[0].id]: [0, 0] } },
    }
    const r = parseAppData(input)
    expect(r.ok).toBe(true)
    if (r.ok) {
      expect(r.data.countdowns.filter((c) => c.pinned)).toHaveLength(1)
      expect(r.data.logs[TODAY]).toEqual({ [base.habits[0].id]: [0] })
    }
  })
})
