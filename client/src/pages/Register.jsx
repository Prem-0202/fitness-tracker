import { useState } from 'react'
import { useNavigate, Link, Navigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Activity,
  ShieldCheck,
  RefreshCw,
  PieChart,
  Trophy,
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
  Moon
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { useToast, Toast } from '../utils/toast'

const FEATURES = [
  { icon: ShieldCheck, color: 'purple', title: 'Private & Encrypted', desc: 'JWT authentication & hashed credentials' },
  { icon: RefreshCw, color: 'cyan', title: 'Synced with Prisma', desc: 'Reliable MongoDB persistence across devices' },
  { icon: PieChart, color: 'green', title: 'Auto Macro Targets', desc: 'Personalized calories, protein & carbs' },
  { icon: Trophy, color: 'orange', title: 'Streaks & Milestones', desc: 'Unlock achievements as you stay consistent' }
]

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
        showToast('Account created! Preparing your studio...', 'success')
        login(data.token, data.user)
        setTimeout(() => navigate('/dashboard'), 450)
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
          <p>Start your data-driven wellness journey</p>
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
          style={{ maxWidth: '510px' }}
          initial={{ opacity: 0, y: 24, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="form-header">
            <h2>Create Account</h2>
            <p>Tailored calorie &amp; macro targets generated automatically</p>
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
                <label htmlFor="reg-email">Email Address</label>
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
                    placeholder="Min 6 characters"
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
                <label htmlFor="confirm-password">Confirm Password</label>
                <div className="input-wrapper">
                  <input
                    type={showPw ? 'text' : 'password'}
                    id="confirm-password"
                    placeholder="Confirm password"
                    value={form.confirmPassword}
                    onChange={update('confirmPassword')}
                    required
                  />
                  <span className="input-icon"><Lock size={16} /></span>
                </div>
              </div>
            </div>

            {form.password && (
              <div style={{ marginTop: '-0.5rem', marginBottom: '1rem' }}>
                <div className="progress-container" style={{ height: '5px' }}>
                  <div
                    className="progress-bar"
                    style={{
                      width: `${(pwScore / 4) * 100}%`,
                      background: pwScore <= 1 ? 'var(--gradient-danger)' : pwScore <= 2 ? 'var(--gradient-warning)' : 'var(--gradient-success)'
                    }}
                  />
                </div>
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
              <label htmlFor="fitnessGoals">Fitness Goal</label>
              <select id="fitnessGoals" value={form.fitnessGoals} onChange={update('fitnessGoals')} required>
                <option value="weight_loss">Weight Loss</option>
                <option value="muscle_gain">Muscle Gain</option>
                <option value="maintenance">Maintenance</option>
                <option value="endurance">Endurance</option>
                <option value="weight_gain">Weight Gain</option>
              </select>
            </div>

            <button type="submit" className="submit-btn" id="register-btn" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 size={18} /> Creating Account...
                </>
              ) : (
                <>
                  <UserPlus size={18} /> Create Account
                </>
              )}
            </button>
          </form>

          <div className="divider">or</div>
          <div className="auth-footer">
            Already have an account? <Link to="/signin">Sign in</Link>
          </div>
        </motion.div>
      </div>

      <Toast toast={toast} />
    </div>
  )
}
