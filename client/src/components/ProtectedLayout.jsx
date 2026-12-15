import { cloneElement, isValidElement, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Sidebar from './Sidebar'
import { TideScrollIndicator } from './TideScroll'
import { PageTransition } from './MotionPrimitives'

export default function ProtectedLayout({ children }) {
  const { token, loading } = useAuth()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner" />
        <p>Syncing TrackBuddy telemetry...</p>
      </div>
    )
  }

  if (!token) {
    return <Navigate to="/signin" replace />
  }

  const contentWithMenuHandler = isValidElement(children)
    ? cloneElement(children, { onOpenMenu: () => setMobileMenuOpen(true) })
    : children

  return (
    <div className="app-layout">
      <div className="ambient-aurora" aria-hidden="true">
        <div className="aurora-orb aurora-orb-1" />
        <div className="aurora-orb aurora-orb-2" />
        <div className="aurora-orb aurora-orb-3" />
      </div>

      <TideScrollIndicator />

      <div
        className={`mobile-backdrop ${mobileMenuOpen ? 'open' : ''}`}
        onClick={() => setMobileMenuOpen(false)}
      />

      <Sidebar mobileOpen={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />

      <main className="main-content">
        <PageTransition>{contentWithMenuHandler}</PageTransition>
        <footer>
          <p>TrackBuddy &copy; 2026 • Performance &amp; Wellness Intelligence • Powered by Prisma</p>
        </footer>
      </main>
    </div>
  )
}
