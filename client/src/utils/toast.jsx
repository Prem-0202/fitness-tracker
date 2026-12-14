import { useState, useCallback } from 'react'

let toastTimeout = null

export function useToast() {
  const [toast, setToast] = useState({ visible: false, message: '', type: 'info' })

  const showToast = useCallback((message, type = 'info') => {
    if (toastTimeout) clearTimeout(toastTimeout)
    setToast({ visible: true, message, type })
    toastTimeout = setTimeout(() => {
      setToast(t => ({ ...t, visible: false }))
    }, 4000)
  }, [])

  return { toast, showToast }
}

export function Toast({ toast }) {
  const icons = {
    error: 'fa-circle-xmark',
    success: 'fa-circle-check',
    info: 'fa-circle-info'
  }

  return (
    <div className={`toast ${toast.type} ${toast.visible ? 'show' : ''}`}>
      <i className={`fas ${icons[toast.type] || icons.info}`}></i>
      {toast.message}
    </div>
  )
}

export function getInitials(name) {
  if (!name) return 'U'
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
}
