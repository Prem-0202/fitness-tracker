import { useState } from 'react'
import { useNavigate, Link, Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useToast, Toast } from '../utils/toast'

export default function Register() {
  const { login, token } = useAuth()
  const navigate = useNavigate()
  const { toast, showToast } = useToast()
  const [form, setForm] = useState({
    name: '', email: '', password: '', confirmPassword: '',
    age: '', gender: 'male', height: '', weight: '', fitnessGoals: 'weight_loss'
  })
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)

  if (token) return <Navigate to="/dashboard" replace />

  const update = (field) => (e) => setForm(f => ({ ...f, [field]: e.target.value }))

  async function handleSubmit(e) {
    e.preventDefault()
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
          age: parseInt(form.age),
          gender: form.gender,
          height: parseInt(form.height),
          weight: parseInt(form.weight),
          fitnessGoals: form.fitnessGoals
        })
      })
      const data = await res.json()
      if (data.success) {
        showToast('Account created! Redirecting...', 'success')
        login(data.token, data.user)
        setTimeout(() => navigate('/dashboard'), 800)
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
      <div className="left-panel">
        <div className="brand">
          <div className="brand-icon"><i className="fas fa-heartbeat"></i></div>
          <h1>TrackBuddy</h1>
          <p>Start your wellness journey today</p>
        </div>
        <div className="features">
          <div className="feature-item">
            <div className="feature-icon purple"><i className="fas fa-shield-alt"></i></div>
            <div className="feature-text">
              <strong>Secure &amp; Private</strong>
              <span>Your data is encrypted and safe</span>
            </div>
          </div>
          <div className="feature-item">
            <div className="feature-icon cyan"><i className="fas fa-sync-alt"></i></div>
            <div className="feature-text">
              <strong>Sync Everywhere</strong>
              <span>Access from any device, anytime</span>
            </div>
          </div>
          <div className="feature-item">
            <div className="feature-icon green"><i className="fas fa-chart-pie"></i></div>
            <div className="feature-text">
              <strong>Detailed Reports</strong>
              <span>Get insights into your health patterns</span>
            </div>
          </div>
          <div className="feature-item">
            <div className="feature-icon orange"><i className="fas fa-trophy"></i></div>
            <div className="feature-text">
              <strong>Goal Tracking</strong>
              <span>Set goals and celebrate milestones</span>
            </div>
          </div>
        </div>
      </div>

      <div className="right-panel">
        <div className="form-card" style={{ maxWidth: '480px' }}>
          <div className="form-header">
            <h2>Create Account 🚀</h2>
            <p>Join thousands of wellness-focused professionals</p>
          </div>

          <form id="register-form" onSubmit={handleSubmit}>
            <div className="form-row">
              <div className="form-group">
                <label>Full Name</label>
                <div className="input-wrapper">
                  <input type="text" id="name" placeholder="John Doe" value={form.name} onChange={update('name')} required />
                  <i className="fas fa-user input-icon"></i>
                </div>
              </div>
              <div className="form-group">
                <label>Email Address</label>
                <div className="input-wrapper">
                  <input type="email" id="reg-email" placeholder="you@example.com" value={form.email} onChange={update('email')} required />
                  <i className="fas fa-envelope input-icon"></i>
                </div>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Password</label>
                <div className="input-wrapper">
                  <input type={showPw ? 'text' : 'password'} id="reg-password" placeholder="Min 6 characters" value={form.password} onChange={update('password')} required style={{ paddingRight: '2.8rem' }} />
                  <i className="fas fa-lock input-icon"></i>
                  <button type="button" className="toggle-pw" onClick={() => setShowPw(v => !v)}>
                    <i className={`fas ${showPw ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                  </button>
                </div>
              </div>
              <div className="form-group">
                <label>Confirm Password</label>
                <div className="input-wrapper">
                  <input type="password" id="confirm-password" placeholder="Confirm password" value={form.confirmPassword} onChange={update('confirmPassword')} required />
                  <i className="fas fa-lock input-icon"></i>
                </div>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Age</label>
                <div className="input-wrapper">
                  <input type="number" id="age" placeholder="25" min="18" max="100" value={form.age} onChange={update('age')} required />
                  <i className="fas fa-birthday-cake input-icon"></i>
                </div>
              </div>
              <div className="form-group">
                <label>Gender</label>
                <select id="gender" value={form.gender} onChange={update('gender')} required>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Height (cm)</label>
                <div className="input-wrapper">
                  <input type="number" id="height" placeholder="175" min="100" max="250" value={form.height} onChange={update('height')} required />
                  <i className="fas fa-ruler-vertical input-icon"></i>
                </div>
              </div>
              <div className="form-group">
                <label>Weight (kg)</label>
                <div className="input-wrapper">
                  <input type="number" id="weight" placeholder="70" min="30" max="300" value={form.weight} onChange={update('weight')} required />
                  <i className="fas fa-weight input-icon"></i>
                </div>
              </div>
            </div>

            <div className="form-group">
              <label>Fitness Goals</label>
              <select id="fitnessGoals" value={form.fitnessGoals} onChange={update('fitnessGoals')} required>
                <option value="weight_loss">Weight Loss</option>
                <option value="muscle_gain">Muscle Gain</option>
                <option value="maintenance">Maintenance</option>
                <option value="endurance">Endurance</option>
              </select>
            </div>

            <button type="submit" className="submit-btn" id="register-btn" disabled={loading}>
              {loading
                ? <><i className="fas fa-spinner fa-spin"></i> Creating Account...</>
                : <><i className="fas fa-user-plus"></i> Create Account</>
              }
            </button>
          </form>

          <div className="divider">or</div>
          <div className="auth-footer">
            Already have an account? <Link to="/signin">Sign in</Link>
          </div>
        </div>
      </div>

      <Toast toast={toast} />
    </div>
  )
}
