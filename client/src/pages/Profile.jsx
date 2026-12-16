import { useState, useEffect, useCallback } from 'react'
import { Line } from 'react-chartjs-2'
import { motion } from 'framer-motion'
import { HeartPulse, Calculator, Save, Lock, LineChart, Loader2, Shield } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import ProtectedLayout from '../components/ProtectedLayout'
import PageHeader from '../components/PageHeader'
import '../components/ChartConfig'
import { getChartOptions } from '../components/ChartConfig'
import { TideParallax, TideHorizonDivider, TideReveal } from '../components/TideScroll'
import { SpotlightCard, AnimatedNumber } from '../components/MotionPrimitives'
import { useToast, Toast, getInitials } from '../utils/toast'

function ProfileContent() {
  const { token, fetchUserProfile } = useAuth()
  const { isDark } = useTheme()
  const { toast, showToast } = useToast()

  const [form, setForm] = useState({
    name: '',
    email: '',
    age: '',
    gender: 'male',
    height: '',
    weight: '',
    fitnessGoals: 'maintenance',
    dailyCalorieTarget: '2000',
    dailyProteinTarget: '150',
    dailyCarbsTarget: '250',
    dailyFatTarget: '65',
    dailyWaterTarget: '8'
  })
  const [autoRecalc, setAutoRecalc] = useState(true)
  const [saving, setSaving] = useState(false)
  const [bmiResult, setBmiResult] = useState(null)
  const [bmiHistory, setBmiHistory] = useState([])
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmNew: '' })
  const [pwSaving, setPwSaving] = useState(false)

  const loadProfileData = useCallback(async () => {
    if (!token) return
    try {
      const [profRes, progRes] = await Promise.all([
        fetch('/api/users/profile', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/progress/stats?days=180', { headers: { Authorization: `Bearer ${token}` } })
      ])

      if (profRes.ok) {
        const data = await profRes.json()
        const u = data.user
        setForm({
          name: u.name || '',
          email: u.email || '',
          age: u.age ?? '',
          gender: u.gender || 'male',
          height: u.height ?? '',
          weight: u.weight ?? '',
          fitnessGoals: u.fitnessGoals || 'maintenance',
          dailyCalorieTarget: String(u.dailyCalorieTarget ?? 2000),
          dailyProteinTarget: String(u.dailyProteinTarget ?? 150),
          dailyCarbsTarget: String(u.dailyCarbsTarget ?? 250),
          dailyFatTarget: String(u.dailyFatTarget ?? 65),
          dailyWaterTarget: String(u.dailyWaterTarget ?? 8)
        })

        if (u.height && u.weight) {
          const h = u.height / 100
          const val = (u.weight / (h * h)).toFixed(1)
          setBmiResult({
            bmi: val,
            cat: val < 18.5 ? 'Underweight' : val < 25 ? 'Normal weight' : val < 30 ? 'Overweight' : 'Obese',
            date: new Date().toISOString()
          })
        }
      }

      if (progRes.ok) {
        const progJson = await progRes.json()
        if (progJson.success) {
          setBmiHistory((progJson.data || []).filter(item => item.bmi))
        }
      }
    } catch {
      showToast('Failed to load profile data', 'error')
    }
  }, [token, showToast])

  useEffect(() => {
    loadProfileData()
  }, [loadProfileData])

  const update = (field) => (e) => setForm(p => ({ ...p, [field]: e.target.value }))

  function calculateBMI() {
    const h = parseFloat(form.height) / 100
    const w = parseFloat(form.weight)
    if (!h || !w) return showToast('Please enter valid height and weight', 'error')
    const bmi = (w / (h * h)).toFixed(1)
    let cat = ''
    if (bmi < 18.5) cat = 'Underweight'
    else if (bmi < 25) cat = 'Normal weight'
    else if (bmi < 30) cat = 'Overweight'
    else cat = 'Obese'
    setBmiResult({ bmi, cat, date: new Date().toISOString() })
    showToast(`BMI calibrated: ${bmi} (${cat})`, 'info')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)

    const body = {
      name: form.name,
      email: form.email,
      age: form.age !== '' ? parseInt(form.age, 10) : undefined,
      gender: form.gender,
      height: form.height !== '' ? parseFloat(form.height) : undefined,
      weight: form.weight !== '' ? parseFloat(form.weight) : undefined,
      fitnessGoals: form.fitnessGoals,
      dailyWaterTarget: form.dailyWaterTarget ? parseInt(form.dailyWaterTarget, 10) : 8
    }

    if (!autoRecalc) {
      body.dailyCalorieTarget = parseInt(form.dailyCalorieTarget, 10)
      body.dailyProteinTarget = parseInt(form.dailyProteinTarget, 10)
      body.dailyCarbsTarget = parseInt(form.dailyCarbsTarget, 10)
      body.dailyFatTarget = parseInt(form.dailyFatTarget, 10)
    }

    try {
      const res = await fetch('/api/users/profile', {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      })
      const json = await res.json()
      if (json.success) {
        showToast('Biometric profile calibrated!', 'success')
        await fetchUserProfile(token)
        await loadProfileData()
      } else {
        showToast(json.message || 'Failed to update profile', 'error')
      }
    } catch {
      showToast('Error updating profile', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function handlePasswordUpdate(e) {
    e.preventDefault()
    if (pwForm.newPassword.length < 6) {
      return showToast('New password must be at least 6 characters', 'error')
    }
    if (pwForm.newPassword !== pwForm.confirmNew) {
      return showToast('New passwords do not match', 'error')
    }

    setPwSaving(true)
    try {
      const res = await fetch('/api/auth/password', {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword: pwForm.currentPassword,
          newPassword: pwForm.newPassword
        })
      })
      const json = await res.json()
      if (json.success) {
        showToast('Password updated!', 'success')
        setPwForm({ currentPassword: '', newPassword: '', confirmNew: '' })
      } else {
        showToast(json.message || 'Could not update password', 'error')
      }
    } catch {
      showToast('Failed to update password', 'error')
    } finally {
      setPwSaving(false)
    }
  }

  const bmiNum = bmiResult ? parseFloat(bmiResult.bmi) : null
  const bmiMarkerPct = bmiNum ? Math.max(4, Math.min(96, ((bmiNum - 14) / (36 - 14)) * 100)) : 50

  const bmiChartPoints =
    bmiHistory.length > 0
      ? bmiHistory
      : bmiResult
        ? [{ date: bmiResult.date, bmi: parseFloat(bmiResult.bmi) }]
        : []

  const bmiChartData = {
    labels: bmiChartPoints.map(p => new Date(p.date).toLocaleDateString()),
    datasets: [
      {
        label: 'BMI',
        data: bmiChartPoints.map(p => p.bmi),
        borderColor: '#34d399',
        backgroundColor: 'rgba(52, 211, 153, 0.16)',
        borderWidth: 2.5,
        tension: 0.35,
        fill: true,
        pointRadius: 5
      }
    ]
  }

  return (
    <>
      <PageHeader
        kicker="Biometrics &amp; Targets"
        title="Athlete Profile"
        subtitle="Calibrate your physical metrics, daily macro targets, and account security"
      />

      {/* Athlete ID Card + BMI Spectrum */}
      <TideParallax offset={10} className="section-gap">
        <SpotlightCard accent="volt" hoverLift={false}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div
                style={{
                  width: 58,
                  height: 58,
                  borderRadius: '50%',
                  background: 'var(--grad-volt)',
                  color: 'var(--volt-ink)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 800,
                  fontSize: '1.2rem'
                }}
              >
                {getInitials(form.name)}
              </div>
              <div>
                <h2 style={{ fontSize: '1.35rem', fontWeight: 800 }}>{form.name || 'Athlete'}</h2>
                <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>{form.email}</div>
                <span className="badge badge-primary" style={{ marginTop: '0.35rem', textTransform: 'capitalize' }}>
                  {(form.fitnessGoals || 'maintenance').replace(/_/g, ' ')}
                </span>
              </div>
            </div>

            <div style={{ minWidth: '240px', flex: '0 1 360px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <span className="kpi-label">BMI Spectrum</span>
                <span className="mono" style={{ fontWeight: 800, fontSize: '1.15rem', color: 'var(--emerald)' }}>
                  {bmiResult ? <><AnimatedNumber value={parseFloat(bmiResult.bmi)} decimals={1} /> • {bmiResult.cat}</> : '--'}
                </span>
              </div>
              <div className="bmi-spectrum">
                {bmiNum && (
                  <motion.div
                    className="bmi-marker"
                    initial={{ left: '50%' }}
                    animate={{ left: `${bmiMarkerPct}%` }}
                    transition={{ type: 'spring', stiffness: 200, damping: 22 }}
                  />
                )}
              </div>
              <div className="mono" style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                <span>18.5</span>
                <span>Healthy (18.5–24.9)</span>
                <span>30+</span>
              </div>
            </div>
          </div>
        </SpotlightCard>
      </TideParallax>

      {/* Biometric Calibration Form */}
      <TideReveal className="section-gap">
        <SpotlightCard hoverLift={false}>
          <div className="card-header">
            <div className="card-title">
              <span className="card-title-icon"><HeartPulse size={15} /></span>
              Calibrate Metrics &amp; Targets
            </div>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', margin: 0, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={autoRecalc}
                onChange={e => setAutoRecalc(e.target.checked)}
                style={{ width: 16, height: 16 }}
              />
              Auto-calculate macro targets
            </label>
          </div>

          <form id="profile-form" onSubmit={handleSubmit}>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="name">Full Name</label>
                <input type="text" id="name" value={form.name} onChange={update('name')} required />
              </div>
              <div className="form-group">
                <label htmlFor="email">Email Address</label>
                <input type="email" id="email" value={form.email} onChange={update('email')} required />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="age">Age</label>
                <input type="number" id="age" min="13" max="110" value={form.age} onChange={update('age')} />
              </div>
              <div className="form-group">
                <label htmlFor="gender">Gender</label>
                <select id="gender" value={form.gender} onChange={update('gender')}>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="height">Height (cm)</label>
                <input type="number" id="height" min="100" max="250" step="0.1" value={form.height} onChange={update('height')} />
              </div>
              <div className="form-group">
                <label htmlFor="weight">Weight (kg)</label>
                <input type="number" id="weight" min="30" max="300" step="0.1" value={form.weight} onChange={update('weight')} />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="fitnessGoals">Training Objective</label>
                <select id="fitnessGoals" value={form.fitnessGoals} onChange={update('fitnessGoals')}>
                  <option value="weight_loss">Weight Loss</option>
                  <option value="muscle_gain">Muscle Gain</option>
                  <option value="maintenance">Maintenance</option>
                  <option value="endurance">Endurance</option>
                  <option value="weight_gain">Weight Gain</option>
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="dailyWaterTarget">Daily Water Target (glasses)</label>
                <input type="number" id="dailyWaterTarget" min="1" max="24" value={form.dailyWaterTarget} onChange={update('dailyWaterTarget')} />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Daily Calories</label>
                <input type="number" min="1000" max="6000" value={form.dailyCalorieTarget} onChange={update('dailyCalorieTarget')} readOnly={autoRecalc} />
              </div>
              <div className="form-group">
                <label>Protein (g)</label>
                <input type="number" min="20" max="400" value={form.dailyProteinTarget} onChange={update('dailyProteinTarget')} readOnly={autoRecalc} />
              </div>
              <div className="form-group">
                <label>Carbs (g)</label>
                <input type="number" min="20" max="600" value={form.dailyCarbsTarget} onChange={update('dailyCarbsTarget')} readOnly={autoRecalc} />
              </div>
              <div className="form-group">
                <label>Fat (g)</label>
                <input type="number" min="15" max="250" value={form.dailyFatTarget} onChange={update('dailyFatTarget')} readOnly={autoRecalc} />
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
              <button type="button" className="btn btn-outline" onClick={calculateBMI}>
                <Calculator size={15} /> Preview BMI
              </button>
              <button type="submit" className="btn" disabled={saving}>
                {saving ? <><Loader2 size={15} className="spin-icon" /> Saving...</> : <><Save size={15} /> Save Profile</>}
              </button>
            </div>
          </form>
        </SpotlightCard>
      </TideReveal>

      <TideHorizonDivider />

      <div className="bento-two">
        <TideReveal delay={0.04}>
          <SpotlightCard accent="emerald" hoverLift={false}>
            <div className="card-header">
              <div className="card-title">
                <span className="card-title-icon"><LineChart size={15} /></span>
                BMI Trend
              </div>
            </div>

            {bmiChartPoints.length === 0 ? (
              <p style={{ textAlign: 'center', padding: '2.5rem 1rem', color: 'var(--text-secondary)' }}>
                Save height &amp; weight and log check-ins in Reports to chart BMI history.
              </p>
            ) : (
              <div className="chart-container" style={{ height: '240px' }}>
                <Line
                  data={bmiChartData}
                  options={getChartOptions(isDark, { beginAtZero: false, suggestedMin: 16, suggestedMax: 32 })}
                />
              </div>
            )}
          </SpotlightCard>
        </TideReveal>

        <TideReveal delay={0.08}>
          <SpotlightCard accent="amber" hoverLift={false}>
            <div className="card-header">
              <div className="card-title">
                <span className="card-title-icon"><Shield size={15} /></span>
                Security &amp; Password
              </div>
            </div>

            <form onSubmit={handlePasswordUpdate}>
              <div className="form-group">
                <label>Current Password (blank if Google-only)</label>
                <input
                  type="password"
                  placeholder="Enter current password"
                  value={pwForm.currentPassword}
                  onChange={e => setPwForm(p => ({ ...p, currentPassword: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label>New Password</label>
                <input
                  type="password"
                  placeholder="Min 6 characters"
                  value={pwForm.newPassword}
                  onChange={e => setPwForm(p => ({ ...p, newPassword: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label>Confirm New Password</label>
                <input
                  type="password"
                  placeholder="Repeat new password"
                  value={pwForm.confirmNew}
                  onChange={e => setPwForm(p => ({ ...p, confirmNew: e.target.value }))}
                  required
                />
              </div>
              <button type="submit" className="btn btn-outline" disabled={pwSaving}>
                {pwSaving ? <><Loader2 size={15} className="spin-icon" /> Updating...</> : <><Lock size={15} /> Update Password</>}
              </button>
            </form>
          </SpotlightCard>
        </TideReveal>
      </div>

      <Toast toast={toast} />
    </>
  )
}

export default function Profile() {
  return (
    <ProtectedLayout>
      <ProfileContent />
    </ProtectedLayout>
  )
}
