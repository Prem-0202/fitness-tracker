import { useState } from 'react'
import { useNavigate, Link, Navigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Activity,
  LineChart,
  Droplets,
  Utensils,
  Dumbbell,
  Mail,
  Lock,
  Eye,
  EyeOff,
  LogIn,
  Loader2,
  Sun,
  Moon
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { useToast, Toast } from '../utils/toast'

const FEATURES = [
  { icon: LineChart, color: 'purple', title: 'Smart Telemetry', desc: 'Real-time health score & energy trends' },
  { icon: Droplets, color: 'cyan', title: 'Tide Hydration', desc: 'Fluid intake tracking with live wave telemetry' },
  { icon: Utensils, color: 'green', title: 'Macro Precision', desc: 'Log meals with protein, carbs & fat goals' },
  { icon: Dumbbell, color: 'orange', title: 'Workout Studio', desc: 'Templates, streaks & personal records' }
]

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

        showToast('Welcome back! Opening your dashboard...', 'success')
        login(data.token, data.user)
        setTimeout(() => navigate('/dashboard'), 450)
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
      <div className="ambient-aurora" aria-hidden="true">
        <div className="aurora-orb aurora-orb-1" />
        <div className="aurora-orb aurora-orb-2" />
      </div>

      <button
        type="button"
        className="icon-btn"
        onClick={toggleTheme}
        title="Toggle Theme"
        style={{ position: 'fixed', top: '1.25rem', right: '1.25rem', zIndex: 20 }}
      >
        {isDark ? <Sun size={17} /> : <Moon size={17} />}
      </button>

      <div className="left-panel">
        <motion.div
          className="brand"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <motion.div
            className="brand-icon"
            animate={{ y: [0, -7, 0] }}
            transition={{ repeat: Infinity, duration: 3.4, ease: 'easeInOut' }}
          >
            <Activity size={34} />
          </motion.div>
          <h1>TrackBuddy</h1>
          <p>Performance &amp; wellness telemetry</p>
        </motion.div>

        <div className="features">
          {FEATURES.map((f, idx) => {
            const Icon = f.icon
            return (
              <motion.div
                key={f.title}
                className="feature-item"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.15 + idx * 0.08, duration: 0.5 }}
                whileHover={{ x: 5 }}
              >
                <div className={`feature-icon ${f.color}`}>
                  <Icon size={19} />
                </div>
                <div className="feature-text">
                  <strong>{f.title}</strong>
                  <span>{f.desc}</span>
                </div>
              </motion.div>
            )
          })}
        </div>
      </div>

      <div className="right-panel">
        <motion.div
          className="form-card"
          initial={{ opacity: 0, y: 24, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="form-header">
            <h2>Welcome back</h2>
            <p>Sign in to continue your wellness journey</p>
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
                <span className="input-icon">
                  <Mail size={16} />
                </span>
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
                <span className="input-icon">
                  <Lock size={16} />
                </span>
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
              <Link to="/reset" className="forgot-link">Session / Reset help</Link>
            </div>

            <button type="submit" className="submit-btn" id="submit-btn" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 size={18} className="spin-icon" /> Signing In...
                </>
              ) : (
                <>
                  <LogIn size={18} /> Sign In
                </>
              )}
            </button>
          </form>

          <div className="divider">or</div>

          <div className="auth-footer">
            Don&apos;t have an account? <Link to="/register">Create one free</Link>
          </div>
        </motion.div>
      </div>

      <Toast toast={toast} />
    </div>
  )
}
