import { NavLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getInitials } from '../utils/toast'

export default function Sidebar() {
  const { user, logout } = useAuth()

  return (
    <aside className="sidebar">
      <NavLink to="/dashboard" className="logo">
        <div className="logo-icon">
          <i className="fas fa-heartbeat"></i>
        </div>
        <div className="logo-text">TrackBuddy</div>
      </NavLink>

      <ul className="nav-links">
        <li>
          <NavLink to="/dashboard" className={({ isActive }) => isActive ? 'active' : ''}>
            <i className="fas fa-chart-line"></i>
            <span>Dashboard</span>
          </NavLink>
        </li>
        <li>
          <NavLink to="/profile" className={({ isActive }) => isActive ? 'active' : ''}>
            <i className="fas fa-user-md"></i>
            <span>Health Profile</span>
          </NavLink>
        </li>
        <li>
          <NavLink to="/nutrition" className={({ isActive }) => isActive ? 'active' : ''}>
            <i className="fas fa-apple-alt"></i>
            <span>Nutrition</span>
          </NavLink>
        </li>
        <li>
          <NavLink to="/fitness" className={({ isActive }) => isActive ? 'active' : ''}>
            <i className="fas fa-running"></i>
            <span>Fitness</span>
          </NavLink>
        </li>
        <li>
          <NavLink to="/hydration" className={({ isActive }) => isActive ? 'active' : ''}>
            <i className="fas fa-tint"></i>
            <span>Hydration</span>
          </NavLink>
        </li>
        <li>
          <NavLink to="/reports" className={({ isActive }) => isActive ? 'active' : ''}>
            <i className="fas fa-chart-bar"></i>
            <span>Reports</span>
          </NavLink>
        </li>
      </ul>

      <div className="sidebar-footer">
        <p>TrackBuddy &copy; 2026</p>
        <p>v2.1.4</p>
      </div>
    </aside>
  )
}
