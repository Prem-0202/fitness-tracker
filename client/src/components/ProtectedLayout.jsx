import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Sidebar from './Sidebar'

export default function ProtectedLayout({ children }) {
  const { token, loading } = useAuth()

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner"></div>
        <p>Loading TrackBuddy...</p>
      </div>
    )
  }

  if (!token) {
    return <Navigate to="/signin" replace />
  }

  return (
    <div className="app-layout">
      <Sidebar />
      <div className="main-content">
        {children}
        <footer>
          <p>TrackBuddy &copy; 2026 | Corporate Wellness Platform | v2.1.4</p>
        </footer>
      </div>
    </div>
  )
}
