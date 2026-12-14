import { useState } from 'react'
import { useNavigate, Link, Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useToast, Toast } from '../utils/toast'

export default function SignIn() {
  const { login, token } = useAuth()
  const navigate = useNavigate()
  const { toast, showToast } = useToast()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)

  if (token) return <Navigate to="/dashboard" replace />

  async function handleSubmit(e) {
    e.preventDefault()
    if (!email || !password) return showToast('Please fill in all fields', 'error')

    setLoading(true)
    const maxRetries = 3
    let attempt = 0

    const tryLogin = async () => {
      attempt++
      if (attempt > 1) showToast(`Server is waking up, please wait... (${attempt}/${maxRetries})`, 'info')

      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password })
        })
        const data = await res.json()

        if (data.success) {
          showToast('Login successful! Redirecting...', 'success')
          login(data.token, data.user)
          setTimeout(() => navigate('/dashboard'), 800)
        } else {
          setLoading(false)
          showToast(data.message || 'Invalid credentials. Please try again.', 'error')
        }
      } catch (err) {
        if (attempt < maxRetries) {
          setTimeout(tryLogin, 3000)
        } else {
          setLoading(false)
          showToast('Server unavailable. Please try again shortly.', 'error')
        }
      }
    }

    tryLogin()
  }

  return (
    <div className="auth-layout">
      <div className="left-panel">
        <div className="brand">
          <div className="brand-icon"><i className="fas fa-heartbeat"></i></div>
          <h1>TrackBuddy</h1>
          <p>Your corporate wellness companion</p>
        </div>
        <div className="features">
          <div className="feature-item">
            <div className="feature-icon purple"><i className="fas fa-chart-line"></i></div>
            <div className="feature-text">
              <strong>Smart Analytics</strong>
              <span>Track your health trends over time</span>
            </div>
          </div>
          <div className="feature-item">
            <div className="feature-icon cyan"><i className="fas fa-tint"></i></div>
            <div className="feature-text">
              <strong>Hydration Tracking</strong>
              <span>Stay on top of your daily water intake</span>
            </div>
          </div>
          <div className="feature-item">
            <div className="feature-icon green"><i className="fas fa-apple-alt"></i></div>
            <div className="feature-text">
              <strong>Nutrition Logging</strong>
              <span>Log meals with calorie breakdowns</span>
            </div>
          </div>
          <div className="feature-item">
            <div className="feature-icon orange"><i className="fas fa-running"></i></div>
            <div className="feature-text">
              <strong>Fitness Goals</strong>
              <span>Set and crush your workout targets</span>
            </div>
          </div>
        </div>
      </div>

      <div className="right-panel">
        <div className="form-card">
          <div className="form-header">
            <h2>Welcome back 👋</h2>
            <p>Sign in to continue your wellness journey</p>
          </div>

          <form id="signin-form" onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Email Address</label>
              <div className="input-wrapper">
                <input
                  type="email"
                  id="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                />
                <i className="fas fa-envelope input-icon"></i>
              </div>
            </div>

            <div className="form-group">
              <label>Password</label>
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
                <i className="fas fa-lock input-icon"></i>
                <button
                  type="button"
                  className="toggle-pw"
                  id="toggle-pw"
                  onClick={() => setShowPw(v => !v)}
                >
                  <i className={`fas ${showPw ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                </button>
              </div>
            </div>

            <div className="form-options">
              <label className="remember-me">
                <input type="checkbox" id="remember" /> Remember me
              </label>
              <Link to="/reset" className="forgot-link">Forgot password?</Link>
            </div>

            <button type="submit" className="submit-btn" id="submit-btn" disabled={loading}>
              {loading
                ? <><i className="fas fa-spinner fa-spin"></i> Signing In...</>
                : <><i className="fas fa-sign-in-alt"></i> Sign In</>
              }
            </button>
          </form>

          <div className="divider">or</div>

          <div className="auth-footer">
            Don&apos;t have an account? <Link to="/register">Create one free</Link>
          </div>
        </div>
      </div>

      <Toast toast={toast} />
    </div>
  )
}
