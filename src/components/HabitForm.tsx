import { useState, type FormEvent } from 'react'
import { Plus, X } from 'lucide-react'
import type { DateKey, Habit, HabitType } from '../types'
import { LIMITS } from '../lib/backup'
import { uid } from '../lib/storage'
import Modal from './Modal'

interface Props {
  open: boolean
  initial: Habit | null
  today: DateKey
  onSave: (h: Habit) => void
  onClose: () => void
}

export default function HabitForm(props: Props) {
  if (!props.open) return null
  return <FormBody {...props} key={props.initial?.id ?? 'new'} />
}

const DEFAULT_STEPS = ['Langkah 1', 'Langkah 2', 'Langkah 3']

function FormBody({ initial, today, onSave, onClose }: Props) {
  const [name, setName] = useState(initial?.name ?? '')
  const [type, setType] = useState<HabitType>(initial?.type ?? 'boolean')
  const [steps, setSteps] = useState<string[]>(initial?.type === 'multi' ? initial.steps : DEFAULT_STEPS)
  const [submitted, setSubmitted] = useState(false)

  const nameError = !name.trim() ? 'Nama kebiasaan wajib diisi.' : ''
  const stepsError =
    type === 'multi' && steps.some((s) => !s.trim()) ? 'Semua sub-indikator harus diberi nama.' : ''
  const valid = !nameError && !stepsError

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setSubmitted(true)
    if (!valid) return
    onSave({
      id: initial?.id ?? uid(),
      name: name.trim(),
      type,
      steps: type === 'multi' ? steps.map((s) => s.trim()) : [],
      createdDate: initial?.createdDate ?? today,
      archivedAt: initial?.archivedAt ?? null,
    })
  }

  const setStep = (i: number, value: string) => setSteps((prev) => prev.map((s, idx) => (idx === i ? value : s)))

  return (
    <Modal open onClose={onClose} title={initial ? 'Edit Kebiasaan' : 'Kebiasaan Baru'}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <div>
          <label htmlFor="hb-name" className="field-label">Nama kebiasaan</label>
          <input
            id="hb-name"
            className="field"
            value={name}
            maxLength={LIMITS.habitName}
            placeholder="mis. Minum 2 liter air"
            onChange={(e) => setName(e.target.value)}
            aria-invalid={submitted && !!nameError}
          />
          {submitted && nameError && <p className="field-error">{nameError}</p>}
        </div>

        <fieldset>
          <legend className="field-label">Tipe</legend>
          <div className="grid grid-cols-2 gap-2 rounded-2xl bg-slate-100 p-1 dark:bg-slate-800">
            {(
              [
                ['boolean', 'Sekali ketuk'],
                ['multi', 'Multi-langkah'],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={type === value}
                disabled={!!initial && initial.type !== value}
                onClick={() => setType(value)}
                className={`min-h-[44px] rounded-xl px-2 text-sm font-semibold transition disabled:opacity-40 ${
                  type === value
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            {initial
              ? 'Tipe tidak dapat diubah setelah kebiasaan dibuat.'
              : type === 'boolean'
                ? 'Satu tombol: centang atau batal dalam sekali ketuk.'
                : 'Beberapa sub-indikator dalam satu kartu, mis. Sholat 5 waktu.'}
          </p>
        </fieldset>

        {type === 'multi' && (
          <div>
            <p className="field-label">Sub-indikator ({steps.length}/{LIMITS.maxSteps})</p>
            <ul className="space-y-2">
              {steps.map((s, i) => (
                <li key={i} className="flex items-center gap-2">
                  <input
                    className="field !min-h-[44px]"
                    value={s}
                    maxLength={LIMITS.stepLabel}
                    aria-label={`Sub-indikator ${i + 1}`}
                    onChange={(e) => setStep(i, e.target.value)}
                  />
                  <button
                    type="button"
                    className="icon-btn"
                    disabled={steps.length <= LIMITS.minSteps}
                    onClick={() => setSteps((prev) => prev.filter((_, idx) => idx !== i))}
                    aria-label={`Hapus sub-indikator ${i + 1}`}
                  >
                    <X className="h-5 w-5" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
            {submitted && stepsError && <p className="field-error">{stepsError}</p>}
            {steps.length < LIMITS.maxSteps && (
              <button
                type="button"
                className="btn-secondary mt-2 w-full"
                onClick={() => setSteps((prev) => [...prev, `Langkah ${prev.length + 1}`])}
              >
                <Plus className="h-4 w-4" aria-hidden /> Tambah sub-indikator
              </button>
            )}
            {initial && (
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                Centang lama dicocokkan berdasarkan urutan sub-indikator, jadi hindari menghapus atau menggeser yang sudah punya riwayat.
              </p>
            )}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 pt-1">
          <button type="button" className="btn-secondary" onClick={onClose}>Batal</button>
          <button type="submit" className="btn-primary">Simpan</button>
        </div>
      </form>
    </Modal>
  )
}
