import { NavLink, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Activity,
  LayoutDashboard,
  HeartPulse,
  Utensils,
  Dumbbell,
  Droplets,
  BarChart3,
  Target
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/fitness', label: 'Fitness', icon: Dumbbell },
  { to: '/nutrition', label: 'Nutrition', icon: Utensils },
  { to: '/hydration', label: 'Hydration', icon: Droplets },
  { to: '/reports', label: 'Reports', icon: BarChart3 },
  { to: '/profile', label: 'Health Profile', icon: HeartPulse }
]

export default function Sidebar({ mobileOpen = false, onClose }) {
  const { user } = useAuth()
  const { pathname } = useLocation()

  const goalLabel = (user?.fitnessGoals || 'maintenance').replace(/_/g, ' ')

  return (
    <aside className={`sidebar ${mobileOpen ? 'mobile-open' : ''}`}>
      <NavLink to="/dashboard" className="logo" onClick={onClose}>
        <motion.div
          className="logo-icon"
          whileHover={{ rotate: [0, -8, 8, 0], scale: 1.05 }}
          transition={{ duration: 0.45 }}
        >
          <Activity size={22} />
        </motion.div>
        <div className="logo-text-wrap">
          <div className="logo-text">TrackBuddy</div>
          <div className="logo-badge">Pulse Studio</div>
        </div>
      </NavLink>

      <div className="nav-section-label">Telemetry &amp; Logs</div>

      <ul className="nav-links">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => {
          const isActive = pathname === to
          return (
            <li key={to}>
              <NavLink
                to={to}
                onClick={onClose}
                className={`nav-item-link ${isActive ? 'active' : ''}`}
              >
                {isActive && (
                  <motion.span
                    layoutId="sidebar-active-pill"
                    className="nav-active-pill"
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                  />
                )}
                <Icon size={18} />
                <span>{label}</span>
              </NavLink>
            </li>
          )
        })}
      </ul>

      <div className="sidebar-goal-card">
        <div className="sidebar-goal-title" style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
          <Target size={13} color="#06b6d4" /> Active Focus
        </div>
        <div className="sidebar-goal-value">{goalLabel}</div>
        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
          Target: <span className="mono">{user?.dailyCalorieTarget ?? 2000}</span> kcal/day
        </div>
      </div>

      <div className="sidebar-footer">
        <span>Prisma + MongoDB</span>
        <span className="mono">v3.0</span>
      </div>
    </aside>
  )
}
