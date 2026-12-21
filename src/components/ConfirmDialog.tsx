import {useEffect} from 'react'
import {AlertTriangle} from 'lucide-react'

export type ConfirmOptions = {
  title: string
  message: string
  confirmLabel?: string
  cancelLabel?: string
  danger?: boolean
}

export function ConfirmDialog({
  options,
  onConfirm,
  onCancel,
}: {
  options: ConfirmOptions | null
  onConfirm: () => void
  onCancel: () => void
}) {
  useEffect(() => {
    if (!options) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onCancel()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [options, onCancel])

  if (!options) return null

  return (
    <div className="dialogBackdrop" role="presentation" onClick={onCancel}>
      <div
        className="dialogCard"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-desc"
        onClick={e => e.stopPropagation()}
      >
        <div className="dialogHead">
          {options.danger && (
            <span className="dialogBadge" aria-hidden="true">
              <AlertTriangle size={20} />
            </span>
          )}
          <h2 id="confirm-title">{options.title}</h2>
        </div>
        <p id="confirm-desc">{options.message}</p>
        <div className="dialogActions">
          <button type="button" className="dialogCancel" onClick={onCancel}>
            {options.cancelLabel ?? 'Cancelar'}
          </button>
          <button
            type="button"
            className={options.danger ? 'dialogConfirm danger' : 'dialogConfirm'}
            onClick={onConfirm}
          >
            {options.confirmLabel ?? 'Confirmar'}
          </button>
        </div>
      </div>
    </div>
  )
}
