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
    setTimeout(() => navigate('/signin'), 1200)
  }

  return (
    <div className="auth-layout" style={{ justifyContent: 'center', alignItems: 'center', padding: '2rem' }}>
      <div className="ambient-aurora" aria-hidden="true">
        <div className="aurora-orb aurora-orb-1" />
        <div className="aurora-orb aurora-orb-2" />
      </div>

      <motion.div
        className="form-card"
        style={{ maxWidth: '460px', textAlign: 'center' }}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div
          style={{
            width: 56,
            height: 56,
            borderRadius: 16,
            background: cleared ? 'rgba(16, 185, 129, 0.16)' : 'rgba(99, 102, 241, 0.16)',
            color: cleared ? 'var(--success)' : 'var(--primary-light)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 1.25rem'
          }}
        >
          {cleared ? <CheckCircle2 size={28} /> : <ShieldAlert size={28} />}
        </div>

        <h2 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '0.5rem' }}>
          {cleared ? 'Session Cleared' : 'Session & Cache Recovery'}
        </h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
          {cleared
            ? 'Local tokens and cached telemetry cleared. Redirecting to Sign In...'
            : 'If you are experiencing login issues or stale tokens, clear your local browser session below. To change your password while signed in, visit Health Profile.'}
        </p>

        {!cleared && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <button type="button" className="submit-btn" onClick={handleClearSession}>
              <RotateCcw size={17} /> Clear Local Session &amp; Sign In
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
