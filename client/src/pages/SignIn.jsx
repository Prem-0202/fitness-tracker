import { useState } from 'react'
import { useNavigate, Link, Navigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Activity,
  Mail,
  Lock,
  Eye,
  EyeOff,
  LogIn,
  Loader2,
  Sun,
  Moon,
  Flame,
  Droplets,
  Zap
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { ConcentricRings } from '../components/MotionPrimitives'
import { useToast, Toast } from '../utils/toast'

export default function SignIn() {
  const { login, token } = useAuth()
  const { isDark, toggleTheme } = useTheme()
  const navigate = useNavigate()
  const { toast, showToast } = useToast()
  const [email, setEmail] = useState(() => localStorage.getItem('rememberEmail') || '')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(() => Boolean(localStorage.getItem('rememberEmail')))
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)

  if (token) return <Navigate to="/dashboard" replace />

  async function handleSubmit(e) {
    e.preventDefault()
    if (!email || !password) return showToast('Please fill in all fields', 'error')

    setLoading(true)
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      })
      const data = await res.json()

      if (data.success) {
        if (remember) localStorage.setItem('rememberEmail', email)
        else localStorage.removeItem('rememberEmail')

        showToast('Authenticated. Entering TrackBuddy Studio...', 'success')
        login(data.token, data.user)
        setTimeout(() => navigate('/dashboard'), 400)
      } else {
        setLoading(false)
        showToast(data.message || 'Invalid credentials. Please try again.', 'error')
      }
    } catch {
      setLoading(false)
      showToast('Server unavailable. Please try again shortly.', 'error')
    }
  }

  return (
    <div className="auth-layout">
      <div className="ambient-stage" aria-hidden="true">
        <div className="stage-grid" />
        <div className="stage-glow stage-glow-volt" />
        <div className="stage-glow stage-glow-cyan" />
      </div>

      <button
        type="button"
        className="icon-btn"
        onClick={toggleTheme}
        title="Toggle Theme"
        style={{ position: 'fixed', top: '1.25rem', right: '1.25rem', zIndex: 20 }}
      >
        {isDark ? <Sun size={16} /> : <Moon size={16} />}
      </button>

      <div className="auth-showcase" style={{ position: 'relative', zIndex: 1 }}>
        <div className="dock-brand">
          <div className="dock-brand-mark">
            <Activity size={18} strokeWidth={2.5} />
          </div>
          <span className="dock-brand-name">TrackBuddy</span>
          <span className="dock-brand-tag">Bio-Studio</span>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65 }}
        >
          <div className="page-kicker">Precision Performance OS</div>
          <h1 style={{ fontSize: 'clamp(2.1rem, 3.3vw, 3rem)', fontWeight: 800, lineHeight: 1.05, marginBottom: '1rem' }}>
            Every rep, meal &amp; tide — <span style={{ color: 'var(--volt)' }}>calibrated.</span>
          </h1>
          <p style={{ color: 'var(--text-secondary)', maxWidth: '430px', fontSize: '0.96rem' }}>
            Track workouts, macro budgets, fluid balance, and body composition inside one fluid telemetry cockpit.
          </p>

          <div className="auth-telemetry-preview">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1.25rem' }}>
              <ConcentricRings score={92} caloriesPct={84} hydrationPct={75} size={156} />
              <div style={{ flex: 1, display: 'grid', gap: '0.7rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.82rem', fontWeight: 600 }}>
                    <Zap size={14} color="#c8ff00" /> Readiness
                  </span>
                  <span className="mono" style={{ fontSize: '0.84rem', color: 'var(--volt)', fontWeight: 700 }}>92%</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.82rem', fontWeight: 600 }}>
                    <Flame size={14} color="#34d399" /> Energy
                  </span>
                  <span className="mono" style={{ fontSize: '0.84rem', color: 'var(--emerald)', fontWeight: 700 }}>1,840 kcal</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.82rem', fontWeight: 600 }}>
                    <Droplets size={14} color="#22d3ee" /> Tide Level
                  </span>
                  <span className="mono" style={{ fontSize: '0.84rem', color: 'var(--cyan)', fontWeight: 700 }}>6 / 8 gls</span>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        <div className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
          Encrypted JWT Auth • Real-time Prisma Persistence
        </div>
      </div>

      <div className="auth-form-stage" style={{ zIndex: 1 }}>
        <motion.div
          className="form-card"
          initial={{ opacity: 0, y: 22, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="form-header">
            <div className="page-kicker">Member Access</div>
            <h2>Sign In</h2>
            <p>Resume your daily wellness telemetry</p>
          </div>

          <form id="signin-form" onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="email">Email Address</label>
              <div className="input-wrapper">
                <input
                  type="email"
                  id="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                />
                <span className="input-icon"><Mail size={16} /></span>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="password">Password</label>
              <div className="input-wrapper">
                <input
                  type={showPw ? 'text' : 'password'}
                  id="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  style={{ paddingRight: '2.8rem' }}
                />
                <span className="input-icon"><Lock size={16} /></span>
                <button
                  type="button"
                  className="toggle-pw"
                  onClick={() => setShowPw(v => !v)}
                  aria-label={showPw ? 'Hide password' : 'Show password'}
                >
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div className="form-options">
              <label className="remember-me">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={e => setRemember(e.target.checked)}
                />
                Remember email
              </label>
              <Link to="/reset" className="forgot-link">Session help</Link>
            </div>

            <button type="submit" className="submit-btn" id="submit-btn" disabled={loading}>
              {loading ? <><Loader2 size={17} className="spin-icon" /> Authenticating...</> : <><LogIn size={17} /> Enter Studio</>}
            </button>
          </form>

          <div className="divider">or</div>
          <div className="auth-footer">
            New to TrackBuddy? <Link to="/register">Create free account</Link>
          </div>
        </motion.div>
      </div>

      <Toast toast={toast} />
    </div>
  )
}
