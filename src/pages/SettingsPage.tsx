import { useRef, useState, type ChangeEvent, type ReactNode } from 'react'
import {
  Archive,
  ArchiveRestore,
  ChevronDown,
  ChevronUp,
  Download,
  Moon,
  Pencil,
  Pin,
  PinOff,
  Plus,
  Smartphone,
  Sun,
  Trash2,
  Upload,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react'
import { useApp } from '../store/AppContext'
import { useToast } from '../components/Toast'
import { useInstallPrompt } from '../hooks/useInstallPrompt'
import { CountdownSummary } from '../components/CountdownCard'
import CountdownForm from '../components/CountdownForm'
import HabitForm from '../components/HabitForm'
import ConfirmDialog from '../components/ConfirmDialog'
import { LIMITS, downloadBackup, parseBackupText, summarize } from '../lib/backup'
import { currentStreak } from '../lib/stats'
import { formatShort } from '../lib/date'
import type { AppData, Countdown, Habit } from '../types'

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="section-title">{title}</h2>
      {children}
    </section>
  )
}

interface PendingImport {
  data: AppData
  fileName: string
  exportedAt?: string
}

type DeleteTarget = { kind: 'countdown'; item: Countdown } | { kind: 'habit'; item: Habit } | null

const RESET_WORD = 'HAPUS'

export default function SettingsPage() {
  const { data, dispatch, today } = useApp()
  const toast = useToast()
  const install = useInstallPrompt()
  const fileRef = useRef<HTMLInputElement>(null)

  const [countdownForm, setCountdownForm] = useState<{ open: boolean; initial: Countdown | null }>({ open: false, initial: null })
  const [habitForm, setHabitForm] = useState<{ open: boolean; initial: Habit | null }>({ open: false, initial: null })
  const [deleting, setDeleting] = useState<DeleteTarget>(null)
  const [pendingImport, setPendingImport] = useState<PendingImport | null>(null)
  const [resetStep, setResetStep] = useState<0 | 1 | 2>(0)
  const [resetText, setResetText] = useState('')

  const activeHabits = data.habits.filter((h) => h.archivedAt === null)
  const archivedHabits = data.habits.filter((h) => h.archivedAt !== null)
  const hasPinned = data.countdowns.some((c) => c.pinned)

  const handleExport = () => {
    try {
      const name = downloadBackup(data)
      toast(`Backup diunduh: ${name}`)
    } catch {
      toast('Gagal membuat file backup.', 'error')
    }
  }

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = '' // izinkan memilih file yang sama lagi
    if (!file) return
    if (file.size > LIMITS.maxFileBytes) {
      toast('File terlalu besar (maksimal 5 MB).', 'error')
      return
    }
    let text: string
    try {
      text = await file.text()
    } catch {
      toast('File tidak dapat dibaca.', 'error')
      return
    }
    const result = parseBackupText(text)
    if (!result.ok) {
      toast(`Import gagal: ${result.error}`, 'error')
      return
    }
    setPendingImport({ data: result.data, fileName: file.name, exportedAt: result.exportedAt })
  }

  const confirmImport = () => {
    if (!pendingImport) return
    dispatch({ type: 'data/replace', data: pendingImport.data })
    setPendingImport(null)
    toast('Import berhasil. Data telah dipulihkan.')
  }

  const confirmDelete = () => {
    if (!deleting) return
    if (deleting.kind === 'countdown') dispatch({ type: 'countdown/delete', id: deleting.item.id })
    else dispatch({ type: 'habit/delete', id: deleting.item.id })
    toast(deleting.kind === 'countdown' ? 'Target dihapus.' : 'Kebiasaan dihapus.')
    setDeleting(null)
  }

  const closeReset = () => {
    setResetStep(0)
    setResetText('')
  }
  const doReset = () => {
    dispatch({ type: 'data/reset' })
    closeReset()
    toast('Semua data lokal telah dihapus.')
  }

  const incoming = pendingImport ? summarize(pendingImport.data) : null
  const current = summarize(data)

  return (
    <div className="space-y-7">
      <header className="px-1">
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Kelola aplikasi</p>
        <h1 className="text-2xl font-extrabold tracking-tight">Pengaturan</h1>
      </header>

      {/* Tema */}
      <Section title="Tema">
        <div className="grid grid-cols-2 gap-1 rounded-2xl bg-slate-200/70 p-1 dark:bg-slate-900" role="group" aria-label="Tema aplikasi">
          {(
            [
              ['dark', 'Gelap', Moon],
              ['light', 'Terang', Sun],
            ] as const
          ).map(([value, label, Icon]) => (
            <button
              key={value}
              type="button"
              aria-pressed={data.settings.theme === value}
              onClick={() => dispatch({ type: 'settings/theme', theme: value })}
              className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl text-sm font-semibold transition ${
                data.settings.theme === value
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden /> {label}
            </button>
          ))}
        </div>
      </Section>

      {/* Kelola Target */}
      <Section title="Kelola Target">
        <ul className="space-y-3">
          {data.countdowns.map((c) => (
            <li key={c.id} className="card p-4">
              <CountdownSummary countdown={c} today={today} />
              <div className="mt-2 flex items-center justify-end gap-1">
                <button
                  type="button"
                  className="icon-btn"
                  aria-pressed={c.pinned}
                  aria-label={c.pinned ? `Lepas pin ${c.title}` : `Pin ${c.title} sebagai target utama`}
                  onClick={() => {
                    dispatch({ type: 'countdown/pin', id: c.id, pinned: !c.pinned })
                    toast(c.pinned ? 'Pin dilepas.' : 'Dijadikan target utama.')
                  }}
                >
                  {c.pinned ? <PinOff className="h-5 w-5 text-indigo-500" aria-hidden /> : <Pin className="h-5 w-5" aria-hidden />}
                </button>
                <button type="button" className="icon-btn" aria-label={`Edit ${c.title}`} onClick={() => setCountdownForm({ open: true, initial: c })}>
                  <Pencil className="h-5 w-5" aria-hidden />
                </button>
                <button
                  type="button"
                  className="icon-btn hover:!bg-rose-50 hover:!text-rose-600 dark:hover:!bg-rose-500/10 dark:hover:!text-rose-300"
                  aria-label={`Hapus ${c.title}`}
                  onClick={() => setDeleting({ kind: 'countdown', item: c })}
                >
                  <Trash2 className="h-5 w-5" aria-hidden />
                </button>
              </div>
            </li>
          ))}
        </ul>
        {data.countdowns.length === 0 && (
          <p className="card mb-3 p-5 text-center text-sm text-slate-500 dark:text-slate-400">Belum ada target.</p>
        )}
        <button type="button" className="btn-secondary mt-3 w-full" onClick={() => setCountdownForm({ open: true, initial: null })}>
          <Plus className="h-4 w-4" aria-hidden /> Tambah Target
        </button>
      </Section>

      {/* Kelola Kebiasaan */}
      <Section title="Kelola Kebiasaan">
        <ul className="space-y-3">
          {activeHabits.map((h, i) => (
            <HabitRow
              key={h.id}
              habit={h}
              streak={currentStreak(h, data.logs, today)}
              canUp={i > 0}
              canDown={i < activeHabits.length - 1}
              onMove={(dir) => dispatch({ type: 'habit/move', id: h.id, dir })}
              onEdit={() => setHabitForm({ open: true, initial: h })}
              onArchive={() => {
                dispatch({ type: 'habit/archive', id: h.id, archived: true, today })
                toast(`"${h.name}" diarsipkan. Riwayat tetap tersimpan.`, 'info')
              }}
              onDelete={() => setDeleting({ kind: 'habit', item: h })}
            />
          ))}
        </ul>
        {activeHabits.length === 0 && (
          <p className="card mb-3 p-5 text-center text-sm text-slate-500 dark:text-slate-400">Belum ada kebiasaan aktif.</p>
        )}
        <button type="button" className="btn-secondary mt-3 w-full" onClick={() => setHabitForm({ open: true, initial: null })}>
          <Plus className="h-4 w-4" aria-hidden /> Tambah Kebiasaan
        </button>

        {archivedHabits.length > 0 && (
          <div className="mt-5">
            <h3 className="section-title">Diarsipkan</h3>
            <ul className="space-y-3">
              {archivedHabits.map((h) => (
                <li key={h.id} className="card flex items-center gap-2 p-3 pl-4">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-600 dark:text-slate-300">{h.name}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Diarsipkan {formatShort(h.archivedAt!)}</p>
                  </div>
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label={`Pulihkan ${h.name}`}
                    onClick={() => {
                      dispatch({ type: 'habit/archive', id: h.id, archived: false, today })
                      toast(`"${h.name}" dipulihkan.`)
                    }}
                  >
                    <ArchiveRestore className="h-5 w-5" aria-hidden />
                  </button>
                  <button
                    type="button"
                    className="icon-btn hover:!bg-rose-50 hover:!text-rose-600 dark:hover:!bg-rose-500/10 dark:hover:!text-rose-300"
                    aria-label={`Hapus ${h.name}`}
                    onClick={() => setDeleting({ kind: 'habit', item: h })}
                  >
                    <Trash2 className="h-5 w-5" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Section>

      {/* Backup */}
      <Section title="Backup & Pindah Perangkat">
        <div className="card space-y-4 p-4">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Data hanya tersimpan di browser ini. Ekspor ke file JSON untuk cadangan atau untuk memindahkannya ke perangkat lain.
          </p>
          <div className="grid grid-cols-2 gap-3">
            <button type="button" className="btn-primary" onClick={handleExport}>
              <Download className="h-4 w-4" aria-hidden /> Export JSON
            </button>
            <button type="button" className="btn-secondary" onClick={() => fileRef.current?.click()}>
              <Upload className="h-4 w-4" aria-hidden /> Import JSON
            </button>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={handleFile}
            data-testid="import-input"
            aria-label="Pilih file backup JSON"
          />
        </div>
      </Section>

      {/* Aplikasi */}
      <Section title="Aplikasi">
        <div className="card space-y-3 p-4">
          <div className="flex items-start gap-3">
            <Smartphone className="mt-0.5 h-5 w-5 shrink-0 text-slate-500 dark:text-slate-400" aria-hidden />
            <div className="text-sm text-slate-600 dark:text-slate-300">
              {install.installed ? (
                <p>Aplikasi sudah terpasang dan bisa dibuka offline.</p>
              ) : (
                <p>
                  Pasang ke layar utama agar tampil layar penuh seperti aplikasi native. Di iPhone: Share → Add to Home Screen.
                </p>
              )}
            </div>
          </div>
          {install.canInstall && (
            <button type="button" className="btn-primary w-full" onClick={install.install}>
              Pasang Aplikasi
            </button>
          )}
          <div className="flex items-start gap-3 border-t border-slate-200 pt-3 dark:border-slate-800">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden />
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Tanpa login dan tanpa server. Datamu tidak pernah meninggalkan perangkat ini.
            </p>
          </div>
        </div>
      </Section>

      {/* Zona berbahaya */}
      <Section title="Zona Berbahaya">
        <div className="card space-y-3 border-rose-200 p-4 dark:border-rose-500/30">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Menghapus seluruh target, kebiasaan, dan riwayat dari perangkat ini. Tindakan ini tidak bisa dibatalkan.
          </p>
          <button type="button" className="btn-ghost-danger w-full" onClick={() => setResetStep(1)}>
            <RotateCcw className="h-4 w-4" aria-hidden /> Reset Semua Data
          </button>
        </div>
      </Section>

      <CountdownForm
        open={countdownForm.open}
        initial={countdownForm.initial}
        today={today}
        hasPinned={hasPinned}
        onClose={() => setCountdownForm({ open: false, initial: null })}
        onSave={(c) => {
          dispatch({ type: 'countdown/upsert', countdown: c })
          setCountdownForm({ open: false, initial: null })
          toast(countdownForm.initial ? 'Target diperbarui.' : 'Target ditambahkan.')
        }}
      />
      <HabitForm
        open={habitForm.open}
        initial={habitForm.initial}
        today={today}
        onClose={() => setHabitForm({ open: false, initial: null })}
        onSave={(h) => {
          dispatch({ type: 'habit/upsert', habit: h })
          setHabitForm({ open: false, initial: null })
          toast(habitForm.initial ? 'Kebiasaan diperbarui.' : 'Kebiasaan ditambahkan.')
        }}
      />

      <ConfirmDialog
        open={deleting !== null}
        title={deleting?.kind === 'countdown' ? 'Hapus target?' : 'Hapus kebiasaan?'}
        tone="danger"
        confirmLabel="Hapus"
        onCancel={() => setDeleting(null)}
        onConfirm={confirmDelete}
      >
        {deleting?.kind === 'countdown' ? (
          <p>
            Target <strong className="text-slate-900 dark:text-white">{deleting.item.title}</strong> akan dihapus permanen.
          </p>
        ) : deleting ? (
          <>
            <p>
              <strong className="text-slate-900 dark:text-white">{deleting.item.name}</strong> beserta seluruh riwayat centangnya akan dihapus permanen.
            </p>
            <p>Ingin menyimpan riwayatnya? Pilih "Arsipkan" saja.</p>
          </>
        ) : null}
      </ConfirmDialog>

      <ConfirmDialog
        open={pendingImport !== null}
        title="Timpa data saat ini?"
        tone="danger"
        confirmLabel="Ya, Timpa"
        onCancel={() => setPendingImport(null)}
        onConfirm={confirmImport}
      >
        {pendingImport && incoming && (
          <>
            <p>
              File <strong className="break-all text-slate-900 dark:text-white">{pendingImport.fileName}</strong> valid
              {pendingImport.exportedAt ? ` (diekspor ${formatShort(pendingImport.exportedAt.slice(0, 10))})` : ''}.
            </p>
            <dl className="grid grid-cols-[1fr_auto_auto] gap-x-4 gap-y-1 rounded-2xl bg-slate-100 p-3 text-xs dark:bg-slate-800">
              <dt />
              <dd className="font-bold">Sekarang</dd>
              <dd className="font-bold">Dari file</dd>
              {(
                [
                  ['Target', current.countdowns, incoming.countdowns],
                  ['Kebiasaan', current.habits, incoming.habits],
                  ['Hari riwayat', current.logDays, incoming.logDays],
                ] as const
              ).map(([label, a, b]) => (
                <div key={label} className="contents">
                  <dt>{label}</dt>
                  <dd className="tabular-nums">{a}</dd>
                  <dd className="font-semibold tabular-nums text-slate-900 dark:text-white">{b}</dd>
                </div>
              ))}
            </dl>
            <p>Data saat ini akan <strong className="text-rose-600 dark:text-rose-300">digantikan sepenuhnya</strong>. Pertimbangkan untuk mengekspor backup dulu.</p>
          </>
        )}
      </ConfirmDialog>

      <ConfirmDialog
        open={resetStep === 1}
        title="Reset semua data?"
        tone="danger"
        confirmLabel="Lanjutkan"
        onCancel={closeReset}
        onConfirm={() => setResetStep(2)}
      >
        <p>
          Seluruh <strong className="text-slate-900 dark:text-white">{current.countdowns} target</strong>,{' '}
          <strong className="text-slate-900 dark:text-white">{current.habits} kebiasaan</strong>, dan{' '}
          <strong className="text-slate-900 dark:text-white">{current.logDays} hari riwayat</strong> akan dihapus dari perangkat ini.
        </p>
        <p>Ekspor backup lebih dulu jika kamu mungkin membutuhkannya lagi.</p>
      </ConfirmDialog>

      <ConfirmDialog
        open={resetStep === 2}
        title="Konfirmasi terakhir"
        tone="danger"
        confirmLabel="Hapus Semua"
        confirmDisabled={resetText.trim().toUpperCase() !== RESET_WORD}
        onCancel={closeReset}
        onConfirm={doReset}
      >
        <label htmlFor="reset-confirm" className="field-label">
          Ketik <strong className="font-mono text-rose-600 dark:text-rose-300">{RESET_WORD}</strong> untuk melanjutkan
        </label>
        <input
          id="reset-confirm"
          className="field font-mono uppercase"
          value={resetText}
          autoComplete="off"
          autoCapitalize="characters"
          onChange={(e) => setResetText(e.target.value)}
          placeholder={RESET_WORD}
        />
      </ConfirmDialog>
    </div>
  )
}

function HabitRow({
  habit,
  streak,
  canUp,
  canDown,
  onMove,
  onEdit,
  onArchive,
  onDelete,
}: {
  habit: Habit
  streak: number
  canUp: boolean
  canDown: boolean
  onMove: (dir: -1 | 1) => void
  onEdit: () => void
  onArchive: () => void
  onDelete: () => void
}) {
  return (
    <li className="card p-3 pl-4">
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <p className="break-words text-sm font-semibold">{habit.name}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {habit.type === 'multi' ? `Multi-langkah · ${habit.steps.length} sub-indikator` : 'Sekali ketuk'}
            {streak > 0 ? ` · Streak ${streak}` : ''}
          </p>
        </div>
        <div className="flex flex-col">
          <button type="button" className="icon-btn !h-7 !w-9" disabled={!canUp} aria-label={`Naikkan ${habit.name}`} onClick={() => onMove(-1)}>
            <ChevronUp className="h-5 w-5" aria-hidden />
          </button>
          <button type="button" className="icon-btn !h-7 !w-9" disabled={!canDown} aria-label={`Turunkan ${habit.name}`} onClick={() => onMove(1)}>
            <ChevronDown className="h-5 w-5" aria-hidden />
          </button>
        </div>
      </div>
      <div className="mt-1 flex items-center justify-end gap-1">
        <button type="button" className="icon-btn" aria-label={`Edit ${habit.name}`} onClick={onEdit}>
          <Pencil className="h-5 w-5" aria-hidden />
        </button>
        <button type="button" className="icon-btn" aria-label={`Arsipkan ${habit.name}`} onClick={onArchive}>
          <Archive className="h-5 w-5" aria-hidden />
        </button>
        <button
          type="button"
          className="icon-btn hover:!bg-rose-50 hover:!text-rose-600 dark:hover:!bg-rose-500/10 dark:hover:!text-rose-300"
          aria-label={`Hapus ${habit.name}`}
          onClick={onDelete}
        >
          <Trash2 className="h-5 w-5" aria-hidden />
        </button>
      </div>
    </li>
  )
}
