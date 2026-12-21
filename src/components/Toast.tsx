import {useEffect} from 'react'
import {AlertTriangle, CheckCircle2, Info, X} from 'lucide-react'

export type ToastTone = 'ok' | 'info' | 'warn'

export function Toast({
  message,
  tone = 'ok',
  onDone,
}: {
  message: string
  tone?: ToastTone
  onDone: () => void
}) {
  useEffect(() => {
    const timer = window.setTimeout(onDone, 3200)
    return () => clearTimeout(timer)
  }, [message, onDone])

  const Icon = tone === 'warn' ? AlertTriangle : tone === 'info' ? Info : CheckCircle2

  return (
    <div className={`toast toast-${tone}`} role="status" aria-live="polite">
      <Icon size={18} aria-hidden="true" />
      <span>{message}</span>
      <button type="button" className="toastClose" aria-label="Fechar aviso" onClick={onDone}>
        <X size={16} />
      </button>
    </div>
  )
}
