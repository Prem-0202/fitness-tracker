import { useState, useCallback, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle2, AlertCircle, Info } from 'lucide-react'

export function useToast() {
  const [toast, setToast] = useState({ visible: false, message: '', type: 'info' })
  const timerRef = useRef(null)

  const showToast = useCallback((message, type = 'info') => {
    if (timerRef.current) clearTimeout(timerRef.current)
    setToast({ visible: true, message, type })
    timerRef.current = setTimeout(() => {
      setToast(t => ({ ...t, visible: false }))
    }, 3800)
  }, [])

  return { toast, showToast }
}

export function Toast({ toast }) {
  const icons = {
    error: AlertCircle,
    success: CheckCircle2,
    info: Info
  }
  const Icon = icons[toast.type] || icons.info

  return (
    <div className="toast-container">
      <AnimatePresence>
        {toast.visible && (
          <motion.div
            key={toast.message}
            className={`toast ${toast.type}`}
            initial={{ opacity: 0, x: 48, scale: 0.94 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 40, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 380, damping: 28 }}
          >
            <Icon size={18} />
            <span>{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export function getInitials(name) {
  if (!name) return 'TB'
  return name
    .split(' ')
    .filter(Boolean)
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}
