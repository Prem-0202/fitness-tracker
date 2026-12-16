import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import TopDock from './TopDock'
import QuickLogModal from './QuickLogModal'
import { TideScrollIndicator } from './TideScroll'
import { PageTransition } from './MotionPrimitives'

export default function ProtectedLayout({ children }) {
  const { token, loading } = useAuth()
  const [quickLogOpen, setQuickLogOpen] = useState(false)

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner" />
        <p className="mono" style={{ fontSize: '0.84rem' }}>Calibrating TrackBuddy Studio...</p>
      </div>
    )
  }

  if (!token) {
    return <Navigate to="/signin" replace />
  }

  return (
    <div className="studio-shell">
      <div className="ambient-stage" aria-hidden="true">
        <div className="stage-grid" />
        <div className="stage-glow stage-glow-volt" />
        <div className="stage-glow stage-glow-cyan" />
      </div>

      <TideScrollIndicator />
      <TopDock onOpenQuickLog={() => setQuickLogOpen(true)} />

      <main className="studio-main">
        <PageTransition>{children}</PageTransition>
      </main>

      <footer className="studio-footer">
        <span>TrackBuddy Studio &copy; 2026</span>
        <span className="mono">Obsidian Volt UI • Prisma + MongoDB</span>
      </footer>

      <QuickLogModal open={quickLogOpen} onClose={() => setQuickLogOpen(false)} />
    </div>
  )
}
