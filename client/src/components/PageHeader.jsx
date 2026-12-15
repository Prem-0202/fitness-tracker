import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Sun, Moon, LogOut, Menu } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { getInitials } from '../utils/toast'

export default function PageHeader({ title, subtitle, onMenuClick }) {
  const { user, logout } = useAuth()
  const { isDark, toggleTheme } = useTheme()
  const initials = getInitials(user?.name)

  return (
    <header className="header">
      <div className="header-left">
        <button
          type="button"
          className="mobile-menu-btn"
          onClick={onMenuClick}
          aria-label="Open navigation menu"
        >
          <Menu size={20} />
        </button>
        <div>
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </div>
      </div>

      <div className="header-actions">
        <motion.button
          type="button"
          className="icon-btn"
          onClick={toggleTheme}
          title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          whileTap={{ scale: 0.9 }}
          whileHover={{ rotate: 15 }}
        >
          {isDark ? <Sun size={17} /> : <Moon size={17} />}
        </motion.button>

        <Link to="/profile" className="user-pill" title="Open Health Profile">
          <div className="user-avatar" id="user-avatar">
            {user?.avatar ? <img src={user.avatar} alt={user.name} /> : initials}
          </div>
          <div className="user-meta">
            <div className="user-name" id="user-name">{user?.name || 'Athlete'}</div>
            <div className="user-role" id="user-email">{user?.email || ''}</div>
          </div>
        </Link>

        <motion.button
          type="button"
          className="icon-btn"
          title="Sign Out"
          onClick={logout}
          whileTap={{ scale: 0.9 }}
        >
          <LogOut size={17} />
        </motion.button>
      </div>
    </header>
  )
}
