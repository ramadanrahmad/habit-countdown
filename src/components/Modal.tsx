import { useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'

interface ModalProps {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  /** "sheet": panel dari bawah (form). "center": dialog di tengah (konfirmasi). */
  variant?: 'sheet' | 'center'
  /** Mencegah menutup lewat klik latar / Escape (mis. saat proses berjalan) */
  dismissable?: boolean
}

export default function Modal({ open, onClose, title, children, variant = 'sheet', dismissable = true }: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    if (!open) return
    const previouslyFocused = document.activeElement as HTMLElement | null
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    // Fokus ke elemen pertama yang bisa diisi, jika tidak ada ke panel.
    const panel = panelRef.current
    const first = panel?.querySelector<HTMLElement>('input, textarea, select')
    ;(first ?? panel)?.focus({ preventScroll: true })

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && dismissable) {
        e.stopPropagation()
        onCloseRef.current()
      }
      if (e.key === 'Tab' && panel) {
        const focusables = panel.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), select, textarea, [href], [tabindex]:not([tabindex="-1"])',
        )
        if (focusables.length === 0) return
        const firstEl = focusables[0]
        const lastEl = focusables[focusables.length - 1]
        if (e.shiftKey && document.activeElement === firstEl) {
          e.preventDefault()
          lastEl.focus()
        } else if (!e.shiftKey && document.activeElement === lastEl) {
          e.preventDefault()
          firstEl.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
      previouslyFocused?.focus?.({ preventScroll: true })
    }
  }, [open, dismissable])

  if (!open) return null

  const isSheet = variant === 'sheet'
  return createPortal(
    <div
      className={`fixed inset-0 z-50 flex justify-center bg-slate-950/60 backdrop-blur-sm animate-fade-in ${
        isSheet ? 'items-end' : 'items-center p-5'
      }`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && dismissable) onClose()
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className={`w-full max-w-[480px] bg-white text-slate-900 shadow-2xl outline-none dark:bg-slate-900 dark:text-slate-100 ${
          isSheet
            ? 'max-h-[92dvh] animate-sheet-up overflow-y-auto rounded-t-[2rem] border-t border-slate-200 pb-[max(1.25rem,env(safe-area-inset-bottom))] dark:border-slate-800'
            : 'animate-toast-in rounded-3xl border border-slate-200 dark:border-slate-800'
        }`}
      >
        <div className="flex items-center justify-between gap-3 px-5 pb-2 pt-5">
          <h2 className="text-lg font-bold">{title}</h2>
          {dismissable && (
            <button type="button" className="icon-btn -mr-2" onClick={onClose} aria-label="Tutup">
              <X className="h-5 w-5" aria-hidden />
            </button>
          )}
        </div>
        <div className="px-5 pb-5">{children}</div>
      </div>
    </div>,
    document.body,
  )
}
