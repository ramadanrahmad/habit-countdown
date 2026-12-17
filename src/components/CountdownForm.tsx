import { useState, type FormEvent } from 'react'
import type { Countdown, DateKey } from '../types'
import { LIMITS } from '../lib/backup'
import { addDays } from '../lib/date'
import { uid } from '../lib/storage'
import Modal from './Modal'

interface Props {
  open: boolean
  /** null = buat baru */
  initial: Countdown | null
  today: DateKey
  hasPinned: boolean
  onSave: (c: Countdown) => void
  onClose: () => void
}

export default function CountdownForm(props: Props) {
  // Remount saat dibuka agar state form selalu segar.
  if (!props.open) return null
  return <FormBody {...props} key={props.initial?.id ?? 'new'} />
}

function FormBody({ initial, today, hasPinned, onSave, onClose }: Props) {
  const [title, setTitle] = useState(initial?.title ?? '')
  const [startDate, setStartDate] = useState(initial?.startDate ?? today)
  const [deadline, setDeadline] = useState(initial?.deadline ?? addDays(today, 30))
  const [pinned, setPinned] = useState(initial?.pinned ?? !hasPinned)
  const [submitted, setSubmitted] = useState(false)

  const errors = {
    title: !title.trim() ? 'Judul target wajib diisi.' : '',
    startDate: !startDate ? 'Tanggal mulai wajib diisi.' : '',
    deadline: !deadline ? 'Tanggal tenggat wajib diisi.' : deadline < startDate ? 'Tenggat tidak boleh lebih awal dari tanggal mulai.' : '',
  }
  const valid = !errors.title && !errors.startDate && !errors.deadline

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setSubmitted(true)
    if (!valid) return
    onSave({
      id: initial?.id ?? uid(),
      title: title.trim(),
      startDate,
      deadline,
      pinned,
    })
  }

  return (
    <Modal open onClose={onClose} title={initial ? 'Edit Target' : 'Target Baru'}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <div>
          <label htmlFor="cd-title" className="field-label">Judul target</label>
          <input
            id="cd-title"
            className="field"
            value={title}
            maxLength={LIMITS.countdownTitle}
            placeholder="mis. Ujian Akhir, Peluncuran Produk"
            onChange={(e) => setTitle(e.target.value)}
            aria-invalid={submitted && !!errors.title}
          />
          {submitted && errors.title && <p className="field-error">{errors.title}</p>}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="min-w-0">
            <label htmlFor="cd-start" className="field-label">Tanggal mulai</label>
            <input
              id="cd-start"
              type="date"
              className="field"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              aria-invalid={submitted && !!errors.startDate}
            />
            {submitted && errors.startDate && <p className="field-error">{errors.startDate}</p>}
          </div>
          <div className="min-w-0">
            <label htmlFor="cd-deadline" className="field-label">Tenggat waktu</label>
            <input
              id="cd-deadline"
              type="date"
              className="field"
              value={deadline}
              min={startDate || undefined}
              onChange={(e) => setDeadline(e.target.value)}
              aria-invalid={submitted && !!errors.deadline}
            />
          </div>
        </div>
        {submitted && errors.deadline && <p className="field-error !mt-0">{errors.deadline}</p>}

        <label className="flex min-h-[48px] cursor-pointer items-center justify-between gap-3 rounded-2xl bg-slate-100 px-4 py-2 dark:bg-slate-800">
          <span>
            <span className="block text-sm font-semibold">Jadikan target utama</span>
            <span className="block text-xs text-slate-500 dark:text-slate-400">
              Tampil di bagian atas halaman Hari Ini{hasPinned && !initial?.pinned ? ' (menggantikan target utama saat ini)' : ''}
            </span>
          </span>
          <input
            type="checkbox"
            role="switch"
            className="h-6 w-11 shrink-0 cursor-pointer appearance-none rounded-full bg-slate-300 transition-colors checked:bg-emerald-600 dark:bg-slate-600 dark:checked:bg-emerald-500 relative before:absolute before:left-0.5 before:top-0.5 before:h-5 before:w-5 before:rounded-full before:bg-white before:shadow before:transition-transform checked:before:translate-x-5"
            checked={pinned}
            onChange={(e) => setPinned(e.target.checked)}
          />
        </label>

        <div className="grid grid-cols-2 gap-3 pt-1">
          <button type="button" className="btn-secondary" onClick={onClose}>Batal</button>
          <button type="submit" className="btn-primary">Simpan</button>
        </div>
      </form>
    </Modal>
  )
}
