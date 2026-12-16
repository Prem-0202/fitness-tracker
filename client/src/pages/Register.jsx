import { useState } from 'react'
import { useNavigate, Link, Navigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Activity,
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Ruler,
  Weight,
  Calendar,
  UserPlus,
  Loader2,
  Sun,
  Moon,
  ShieldCheck,
  Target,
  Sparkles
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { useToast, Toast } from '../utils/toast'

export default function Register() {
  const { login, token } = useAuth()
  const { isDark, toggleTheme } = useTheme()
  const navigate = useNavigate()
  const { toast, showToast } = useToast()
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    age: '',
    gender: 'male',
    height: '',
    weight: '',
    fitnessGoals: 'weight_loss'
  })
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)

  if (token) return <Navigate to="/dashboard" replace />

  const update = (field) => (e) => setForm(f => ({ ...f, [field]: e.target.value }))

  const pwScore =
    (form.password.length >= 6 ? 1 : 0) +
    (/[A-Z]/.test(form.password) ? 1 : 0) +
    (/\d/.test(form.password) ? 1 : 0) +
    (/[^A-Za-z0-9]/.test(form.password) ? 1 : 0)

  async function handleSubmit(e) {
    e.preventDefault()
    if (form.password.length < 6) {
      return showToast('Password must be at least 6 characters', 'error')
    }
    if (form.password !== form.confirmPassword) {
      return showToast('Passwords do not match', 'error')
    }

    setLoading(true)
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          password: form.password,
          age: form.age ? parseInt(form.age, 10) : undefined,
          gender: form.gender,
          height: form.height ? parseFloat(form.height) : undefined,
          weight: form.weight ? parseFloat(form.weight) : undefined,
          fitnessGoals: form.fitnessGoals
        })
      })
      const data = await res.json()
      if (data.success) {
        showToast('Profile calibrated! Launching dashboard...', 'success')
        login(data.token, data.user)
        setTimeout(() => navigate('/dashboard'), 400)
      } else {
        showToast(data.message || 'Registration failed', 'error')
      }
    } catch {
      showToast('Server unavailable. Please try again.', 'error')
    } finally {
      setLoading(false)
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
          <div className="page-kicker">Biometric Calibration</div>
          <h1 style={{ fontSize: 'clamp(2.1rem, 3.2vw, 2.9rem)', fontWeight: 800, lineHeight: 1.06, marginBottom: '1rem' }}>
            Built for athletes &amp; <span style={{ color: 'var(--volt)' }}>daily clarity.</span>
          </h1>
          <p style={{ color: 'var(--text-secondary)', maxWidth: '430px', fontSize: '0.95rem', marginBottom: '2rem' }}>
            Enter your baseline biometrics once — we automatically calculate your BMR, daily calories, and protein/carb/fat budgets.
          </p>

          <div style={{ display: 'grid', gap: '0.85rem', maxWidth: '420px' }}>
            <div className="spotlight-card" style={{ padding: '1rem 1.2rem', display: 'flex', alignItems: 'center', gap: '0.9rem' }}>
              <div className="kpi-badge volt"><Target size={18} /></div>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>Adaptive Macro Targets</div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Goal-tuned calorie &amp; macro breakdown</div>
              </div>
            </div>
            <div className="spotlight-card" style={{ padding: '1rem 1.2rem', display: 'flex', alignItems: 'center', gap: '0.9rem' }}>
              <div className="kpi-badge cyan"><Sparkles size={18} /></div>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>Tide Scroll Telemetry</div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Fluid scroll-driven analytics &amp; hydration waves</div>
              </div>
            </div>
            <div className="spotlight-card" style={{ padding: '1rem 1.2rem', display: 'flex', alignItems: 'center', gap: '0.9rem' }}>
              <div className="kpi-badge emerald"><ShieldCheck size={18} /></div>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>Prisma MongoDB Sync</div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Persisted across workouts, meals &amp; check-ins</div>
              </div>
            </div>
          </div>
        </motion.div>

        <div className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
          Takes under 30 seconds to calibrate
        </div>
      </div>

      <div className="auth-form-stage" style={{ zIndex: 1 }}>
        <motion.div
          className="form-card"
          style={{ maxWidth: '500px' }}
          initial={{ opacity: 0, y: 22, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="form-header">
            <div className="page-kicker">Onboarding</div>
            <h2>Create Account</h2>
            <p>Set your baseline metrics and training objective</p>
          </div>

          <form id="register-form" onSubmit={handleSubmit}>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="name">Full Name</label>
                <div className="input-wrapper">
                  <input type="text" id="name" placeholder="Alex Mercer" value={form.name} onChange={update('name')} required />
                  <span className="input-icon"><User size={16} /></span>
                </div>
              </div>
              <div className="form-group">
                <label htmlFor="reg-email">Email</label>
                <div className="input-wrapper">
                  <input type="email" id="reg-email" placeholder="you@example.com" value={form.email} onChange={update('email')} required />
                  <span className="input-icon"><Mail size={16} /></span>
                </div>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="reg-password">Password</label>
                <div className="input-wrapper">
                  <input
                    type={showPw ? 'text' : 'password'}
                    id="reg-password"
                    placeholder="Min 6 chars"
                    value={form.password}
                    onChange={update('password')}
                    required
                    style={{ paddingRight: '2.6rem' }}
                  />
                  <span className="input-icon"><Lock size={16} /></span>
                  <button type="button" className="toggle-pw" onClick={() => setShowPw(v => !v)}>
                    {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
              <div className="form-group">
                <label htmlFor="confirm-password">Confirm</label>
                <div className="input-wrapper">
                  <input
                    type={showPw ? 'text' : 'password'}
                    id="confirm-password"
                    placeholder="Repeat password"
                    value={form.confirmPassword}
                    onChange={update('confirmPassword')}
                    required
                  />
                  <span className="input-icon"><Lock size={16} /></span>
                </div>
              </div>
            </div>

            {form.password && (
              <div className="progress-container" style={{ height: '4px', marginBottom: '0.9rem', marginTop: '-0.4rem' }}>
                <div
                  className="progress-bar"
                  style={{
                    width: `${(pwScore / 4) * 100}%`,
                    background: pwScore <= 1 ? 'var(--grad-ember)' : pwScore <= 2 ? 'var(--grad-amber)' : 'var(--grad-emerald)'
                  }}
                />
              </div>
            )}

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="age">Age</label>
                <div className="input-wrapper">
                  <input type="number" id="age" placeholder="25" min="13" max="110" value={form.age} onChange={update('age')} required />
                  <span className="input-icon"><Calendar size={16} /></span>
                </div>
              </div>
              <div className="form-group">
                <label htmlFor="gender">Gender</label>
                <select id="gender" value={form.gender} onChange={update('gender')} required>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="height">Height (cm)</label>
                <div className="input-wrapper">
                  <input type="number" id="height" placeholder="175" min="100" max="250" value={form.height} onChange={update('height')} required />
                  <span className="input-icon"><Ruler size={16} /></span>
                </div>
              </div>
              <div className="form-group">
                <label htmlFor="weight">Weight (kg)</label>
                <div className="input-wrapper">
                  <input type="number" id="weight" placeholder="70" min="30" max="300" step="0.1" value={form.weight} onChange={update('weight')} required />
                  <span className="input-icon"><Weight size={16} /></span>
                </div>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="fitnessGoals">Training Objective</label>
              <select id="fitnessGoals" value={form.fitnessGoals} onChange={update('fitnessGoals')} required>
                <option value="weight_loss">Weight Loss</option>
                <option value="muscle_gain">Muscle Gain</option>
                <option value="maintenance">Maintenance</option>
                <option value="endurance">Endurance</option>
                <option value="weight_gain">Weight Gain</option>
              </select>
            </div>

            <button type="submit" className="submit-btn" id="register-btn" disabled={loading}>
              {loading ? <><Loader2 size={17} className="spin-icon" /> Calibrating...</> : <><UserPlus size={17} /> Launch Studio</>}
            </button>
          </form>

          <div className="divider">or</div>
          <div className="auth-footer">
            Already registered? <Link to="/signin">Sign in</Link>
          </div>
        </motion.div>
      </div>

      <Toast toast={toast} />
    </div>
  )
}
