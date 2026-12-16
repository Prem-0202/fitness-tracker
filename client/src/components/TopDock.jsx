import { NavLink, Link, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Activity,
  LayoutDashboard,
  Dumbbell,
  Utensils,
  Droplets,
  BarChart3,
  HeartPulse,
  Plus,
  Sun,
  Moon,
  LogOut
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { getInitials } from '../utils/toast'

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/fitness', label: 'Fitness', icon: Dumbbell },
  { to: '/nutrition', label: 'Nutrition', icon: Utensils },
  { to: '/hydration', label: 'Hydration', icon: Droplets },
  { to: '/reports', label: 'Reports', icon: BarChart3 },
  { to: '/profile', label: 'Profile', icon: HeartPulse }
]

export default function TopDock({ onOpenQuickLog }) {
  const { user, logout } = useAuth()
  const { isDark, toggleTheme } = useTheme()
  const { pathname } = useLocation()
  const initials = getInitials(user?.name)

  return (
    <>
      <div className="top-dock-wrap">
        <header className="top-dock">
          <Link to="/dashboard" className="dock-brand">
            <motion.div
              className="dock-brand-mark"
              whileHover={{ rotate: 180, scale: 1.06 }}
              transition={{ type: 'spring', stiffness: 280, damping: 18 }}
            >
              <Activity size={18} strokeWidth={2.5} />
            </motion.div>
            <span className="dock-brand-name">TrackBuddy</span>
            <span className="dock-brand-tag">Studio</span>
          </Link>

          <nav className="dock-nav" aria-label="Primary navigation">
            {NAV_ITEMS.map(({ to, label, icon: Icon }) => {
              const active = pathname === to
              return (
                <NavLink key={to} to={to} className={`dock-link ${active ? 'active' : ''}`}>
                  {active && (
                    <motion.span
                      layoutId="dock-active-pill"
                      className="dock-active-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    />
                  )}
                  <Icon size={15} />
                  <span>{label}</span>
                </NavLink>
              )
            })}
          </nav>

          <div className="dock-actions">
            <button
              type="button"
              className="quick-log-trigger"
              onClick={onOpenQuickLog}
              title="Quick Log Entry"
            >
              <Plus size={15} strokeWidth={2.6} />
              <span>Quick Log</span>
            </button>

            <button
              type="button"
              className="icon-btn"
              onClick={toggleTheme}
              title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label="Toggle theme"
            >
              {isDark ? <Sun size={16} /> : <Moon size={16} />}
            </button>

            <Link to="/profile" className="user-pill" title="Health Profile">
              <div className="user-avatar" id="user-avatar">
                {user?.avatar ? <img src={user.avatar} alt={user.name} /> : initials}
              </div>
              <div className="user-meta">
                <div className="user-name" id="user-name">{user?.name || 'Athlete'}</div>
                <div className="user-role" id="user-email">{user?.email || ''}</div>
              </div>
            </Link>

            <button
              type="button"
              className="icon-btn"
              onClick={logout}
              title="Sign Out"
              aria-label="Sign out"
            >
              <LogOut size={16} />
            </button>
          </div>
        </header>
      </div>

      {/* Responsive Mobile Bottom Floating Dock */}
      <nav className="mobile-bottom-dock" aria-label="Mobile navigation">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => {
          const active = pathname === to
          return (
            <NavLink key={to} to={to} className={`mobile-dock-item ${active ? 'active' : ''}`}>
              <Icon size={18} />
              <span>{label}</span>
            </NavLink>
          )
        })}
      </nav>
    </>
  )
}
