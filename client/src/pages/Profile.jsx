import { useState, useEffect, useRef } from 'react'
import { useAuth } from '../context/AuthContext'
import ProtectedLayout from '../components/ProtectedLayout'
import PageHeader from '../components/PageHeader'
import { useToast, Toast } from '../utils/toast'
import { getInitials } from '../utils/toast'

function ProfileContent() {
  const { user, token, fetchUserProfile } = useAuth()
  const { toast, showToast } = useToast()
  const chartRef = useRef(null)
  const [form, setForm] = useState({
    name: '', email: '', age: '', gender: 'male', height: '', weight: '',
    fitnessGoals: 'weight_loss', dailyCalorieTarget: ''
  })
  const [bmiResult, setBmiResult] = useState(null)

  useEffect(() => {
    loadProfile()
  }, [])

  useEffect(() => {
    const ctx = document.getElementById('bmi-chart')
    if (!ctx || !window.Chart) return
    if (chartRef.current) chartRef.current.destroy()

    chartRef.current = new window.Chart(ctx, {
      type: 'line',
      data: {
        labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
        datasets: [{
          label: 'BMI',
          data: [23.2, 22.8, 23.1, 22.9, 23.4, 23.6],
          borderColor: '#10b981',
          backgroundColor: 'rgba(16,185,129,0.1)',
          tension: 0.3,
          fill: true
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { labels: { color: '#f8fafc' } } },
        scales: {
          y: { suggestedMin: 18, suggestedMax: 25, ticks: { color: '#94a3b8' }, grid: { color: 'rgba(255,255,255,0.1)' } },
          x: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(255,255,255,0.1)' } }
        }
      }
    })

    return () => { if (chartRef.current) chartRef.current.destroy() }
  }, [])

  async function loadProfile() {
    try {
      const res = await fetch('/api/users/profile', {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.ok) {
        const data = await res.json()
        const u = data.user
        setForm({
          name: u.name || '',
          email: u.email || '',
          age: u.age || '',
          gender: u.gender || 'male',
          height: u.height || '',
          weight: u.weight || '',
          fitnessGoals: u.fitnessGoals || 'weight_loss',
          dailyCalorieTarget: u.dailyCalorieTarget || ''
        })
      }
    } catch {}
  }

  async function handleSubmit(e) {
    e.preventDefault()
    try {
      const res = await fetch('/api/users/profile', {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name, email: form.email,
          age: parseInt(form.age), gender: form.gender,
          height: parseInt(form.height), weight: parseInt(form.weight),
          fitnessGoals: form.fitnessGoals
        })
      })
      if (res.ok) {
        showToast('Profile updated successfully!', 'success')
        await fetchUserProfile(token)
      } else {
        showToast('Failed to update profile', 'error')
      }
    } catch {
      showToast('Error updating profile', 'error')
    }
  }

  function calculateBMI() {
    const h = parseFloat(form.height) / 100
    const w = parseFloat(form.weight)
    if (!h || !w) return showToast('Please enter height and weight', 'error')
    const bmi = (w / (h * h)).toFixed(1)
    let cat = ''
    if (bmi < 18.5) cat = 'Underweight'
    else if (bmi < 25) cat = 'Normal weight'
    else if (bmi < 30) cat = 'Overweight'
    else cat = 'Obese'
    setBmiResult({ bmi, cat })
  }

  const update = (field) => (e) => setForm(p => ({ ...p, [field]: e.target.value }))

  return (
    <>
      <PageHeader title="Health Profile" />

      <div className="card">
        <div className="card-header">
          <div className="card-title"><i className="fas fa-user-md"></i> Health Profile</div>
        </div>
        <form id="profile-form" onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="name">Full Name</label>
              <input type="text" id="name" value={form.name} onChange={update('name')} required />
            </div>
            <div className="form-group">
              <label htmlFor="email">Email</label>
              <input type="email" id="email" value={form.email} onChange={update('email')} required />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="age">Age</label>
              <input type="number" id="age" min="18" max="100" value={form.age} onChange={update('age')} required />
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
              <input type="number" id="height" min="100" max="250" value={form.height} onChange={update('height')} required />
            </div>
            <div className="form-group">
              <label htmlFor="weight">Weight (kg)</label>
              <input type="number" id="weight" min="30" max="200" value={form.weight} onChange={update('weight')} required />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="fitnessGoals">Fitness Goals</label>
              <select id="fitnessGoals" value={form.fitnessGoals} onChange={update('fitnessGoals')} required>
                <option value="weight_loss">Weight Loss</option>
                <option value="muscle_gain">Muscle Gain</option>
                <option value="maintenance">Maintenance</option>
                <option value="endurance">Endurance</option>
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="dailyCalorieTarget">Daily Calorie Target</label>
              <input type="number" id="dailyCalorieTarget" min="1000" max="5000" value={form.dailyCalorieTarget} readOnly />
            </div>
          </div>
          <div className="form-row">
            <button type="button" id="calculate-bmi-btn" className="btn btn-outline" onClick={calculateBMI}>
              <i className="fas fa-calculator"></i> Calculate BMI
            </button>
            <button type="submit" className="btn">
              <i className="fas fa-save"></i> Update Profile
            </button>
          </div>
        </form>

        {bmiResult && (
          <div id="bmi-result" style={{
            marginTop: '1.5rem',
            background: 'rgba(99,102,241,0.1)',
            padding: '1.5rem',
            borderRadius: '12px',
            textAlign: 'center'
          }}>
            <h3 style={{ marginBottom: '0.5rem' }}>BMI Result</h3>
            <div style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--primary-light)' }}>{bmiResult.bmi}</div>
            <div style={{ fontSize: '1.2rem', marginTop: '0.5rem' }}>{bmiResult.cat}</div>
            <div style={{ marginTop: '1rem', fontSize: '0.9rem', color: 'var(--gray)' }}>A healthy BMI range is 18.5 to 24.9</div>
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-header">
          <div className="card-title"><i className="fas fa-history"></i> BMI History</div>
        </div>
        <div className="chart-container">
          <canvas id="bmi-chart"></canvas>
        </div>
      </div>

      <Toast toast={toast} />
    </>
  )
}

export default function Profile() {
  return <ProtectedLayout><ProfileContent /></ProtectedLayout>
}
