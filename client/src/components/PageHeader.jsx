import { useAuth } from '../context/AuthContext'
import { getInitials } from '../utils/toast'

export default function PageHeader({ title, subtitle }) {
  const { user, logout } = useAuth()
  const initials = getInitials(user?.name)

  return (
    <header className="header">
      <div className="header-left">
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      <div className="user-profile">
        <div className="user-avatar" id="user-avatar">{initials}</div>
        <div>
          <div className="user-name" id="user-name">{user?.name || 'Loading...'}</div>
          <div className="user-role" id="user-email">{user?.email || ''}</div>
        </div>
        <button
          className="btn btn-outline"
          style={{ padding: '0.45rem 0.7rem', marginLeft: '0.5rem' }}
          title="Logout"
          onClick={logout}
        >
          <i className="fas fa-sign-out-alt"></i>
        </button>
      </div>
    </header>
  )
}
