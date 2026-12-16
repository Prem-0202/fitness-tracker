import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { RotateCcw, ArrowLeft, ShieldAlert, CheckCircle2 } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export default function Reset() {
  const { logout } = useAuth()
  const navigate = useNavigate()
  const [cleared, setCleared] = useState(false)

  function handleClearSession() {
    logout()
    localStorage.clear()
    sessionStorage.clear()
    setCleared(true)
    setTimeout(() => navigate('/signin'), 1100)
  }

  return (
    <div className="auth-layout" style={{ gridTemplateColumns: '1fr', placeItems: 'center', padding: '2rem' }}>
      <div className="ambient-stage" aria-hidden="true">
        <div className="stage-grid" />
        <div className="stage-glow stage-glow-volt" />
        <div className="stage-glow stage-glow-cyan" />
      </div>

      <motion.div
        className="form-card"
        style={{ maxWidth: '450px', textAlign: 'center', position: 'relative', zIndex: 1 }}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div
          className={`kpi-badge ${cleared ? 'emerald' : 'volt'}`}
          style={{ width: 54, height: 54, borderRadius: 16, margin: '0 auto 1.2rem' }}
        >
          {cleared ? <CheckCircle2 size={26} /> : <ShieldAlert size={26} />}
        </div>

        <h2 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '0.5rem' }}>
          {cleared ? 'Session Cleared' : 'Session Recovery'}
        </h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
          {cleared
            ? 'Local tokens and cached telemetry cleared. Returning to Sign In...'
            : 'Clear local auth tokens and browser cache if you experience login trouble. To change your password while signed in, visit Profile.'}
        </p>

        {!cleared && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
            <button type="button" className="submit-btn" onClick={handleClearSession}>
              <RotateCcw size={16} /> Clear Session &amp; Sign In
            </button>
            <Link to="/signin" className="btn btn-outline" style={{ width: '100%' }}>
              <ArrowLeft size={16} /> Back to Sign In
            </Link>
          </div>
        )}
      </motion.div>
    </div>
  )
}
