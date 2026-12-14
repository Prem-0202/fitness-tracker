import { useState, useEffect, useRef } from 'react'
import { useAuth } from '../context/AuthContext'
import ProtectedLayout from '../components/ProtectedLayout'
import PageHeader from '../components/PageHeader'
import { useToast, Toast } from '../utils/toast'

function ReportsContent() {
  const { token } = useAuth()
  const { toast, showToast } = useToast()
  const chartRef = useRef(null)
  const [reportPeriod, setReportPeriod] = useState('week')
  const [reportType, setReportType] = useState('summary')
  const [progressData, setProgressData] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [progressForm, setProgressForm] = useState({
    weight: '', bodyFat: '', muscleMass: '', chest: '', waist: '', hips: '', arms: '', thighs: '', notes: ''
  })

  useEffect(() => {
    fetchProgress()
  }, [])

  useEffect(() => {
    const ctx = document.getElementById('progress-chart')
    if (!ctx || !window.Chart) return
    if (chartRef.current) chartRef.current.destroy()

    chartRef.current = new window.Chart(ctx, {
      type: 'line',
      data: {
        labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
        datasets: [
          {
            label: 'Weight (kg)',
            data: [75, 74.2, 73.8, 73.1],
            borderColor: '#6366f1',
            backgroundColor: 'rgba(99,102,241,0.1)',
            tension: 0.3, fill: true
          },
          {
            label: 'Body Fat (%)',
            data: [22, 21.5, 21, 20.5],
            borderColor: '#10b981',
            backgroundColor: 'rgba(16,185,129,0.1)',
            tension: 0.3, fill: true
          }
        ]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { labels: { color: '#f8fafc' } } },
        scales: {
          y: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(255,255,255,0.1)' } },
          x: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(255,255,255,0.1)' } }
        }
      }
    })

    return () => { if (chartRef.current) chartRef.current.destroy() }
  }, [])

  async function fetchProgress() {
    try {
      const res = await fetch('/api/progress', { headers: { Authorization: `Bearer ${token}` } })
      if (res.ok) {
        const data = await res.json()
        if (data.success) setProgressData(data.data || [])
      }
    } catch {}
  }

  async function handleProgressSubmit(e) {
    e.preventDefault()
    try {
      const res = await fetch('/api/progress', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          weight: parseFloat(progressForm.weight),
          bodyFat: parseFloat(progressForm.bodyFat),
          muscleMass: parseFloat(progressForm.muscleMass),
          measurements: {
            chest: parseFloat(progressForm.chest),
            waist: parseFloat(progressForm.waist),
            hips: parseFloat(progressForm.hips),
            arms: parseFloat(progressForm.arms),
            thighs: parseFloat(progressForm.thighs)
          },
          notes: progressForm.notes
        })
      })
      const data = await res.json()
      if (data.success) {
        showToast('Progress saved!', 'success')
        setShowForm(false)
        setProgressForm({ weight: '', bodyFat: '', muscleMass: '', chest: '', waist: '', hips: '', arms: '', thighs: '', notes: '' })
        await fetchProgress()
      } else {
        showToast(data.message || 'Failed to save progress', 'error')
      }
    } catch {
      showToast('Error saving progress', 'error')
    }
  }

  function exportPDF() { window.print() }

  function exportCSV() {
    const workouts = JSON.parse(localStorage.getItem('workoutItems') || '[]')
    const calories = parseInt(localStorage.getItem('totalCalories')) || 0
    const water = parseInt(localStorage.getItem('waterCount')) || 0

    const rows = [
      ['Date', 'Total Calories', 'Water Glasses'],
      [new Date().toLocaleDateString(), calories, water],
      [],
      ['Workout', 'Type', 'Duration', 'Calories Burned'],
      ...workouts.map(w => [w.name, w.type, w.duration, w.caloriesBurned || 0])
    ]

    const csv = rows.map(r => r.join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'trackbuddy-report.csv'
    a.click()
  }

  const upd = (f) => (e) => setProgressForm(p => ({ ...p, [f]: e.target.value }))

  const latestProgress = progressData[0]

  return (
    <>
      <PageHeader title="Health Reports & Analytics" />

      <div className="card">
        <div className="card-header">
          <div className="card-title"><i className="fas fa-file-alt"></i> Health Reports &amp; Analytics</div>
          <div className="card-actions">
            <button className="btn" id="export-pdf-btn" onClick={exportPDF}><i className="fas fa-file-pdf"></i> Export PDF</button>
            <button className="btn" id="export-csv-btn" onClick={exportCSV}><i className="fas fa-file-csv"></i> Export CSV</button>
          </div>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label>Report Period</label>
            <select id="report-period" value={reportPeriod} onChange={e => setReportPeriod(e.target.value)}>
              <option value="week">Last 7 Days</option>
              <option value="month">Last 30 Days</option>
              <option value="quarter">Last 3 Months</option>
            </select>
          </div>
          <div className="form-group">
            <label>Report Type</label>
            <select id="report-type" value={reportType} onChange={e => setReportType(e.target.value)}>
              <option value="summary">Health Summary</option>
              <option value="nutrition">Nutrition Analysis</option>
              <option value="fitness">Fitness Progress</option>
              <option value="hydration">Hydration Report</option>
            </select>
          </div>
          <button className="btn" style={{ alignSelf: 'flex-end' }}>
            <i className="fas fa-chart-bar"></i> Generate Report
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="card-title"><i className="fas fa-body"></i> Body Progress Tracking</div>
          <div className="card-actions">
            <button className="btn" id="add-progress-btn" onClick={() => setShowForm(v => !v)}>
              <i className="fas fa-plus"></i> Add Progress
            </button>
          </div>
        </div>

        {showForm && (
          <form id="progress-form" onSubmit={handleProgressSubmit} style={{ marginBottom: '1.5rem' }}>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="weight">Weight (kg)</label>
                <input type="number" id="weight" step="0.1" value={progressForm.weight} onChange={upd('weight')} required />
              </div>
              <div className="form-group">
                <label htmlFor="body-fat">Body Fat (%)</label>
                <input type="number" id="body-fat" step="0.1" value={progressForm.bodyFat} onChange={upd('bodyFat')} required />
              </div>
              <div className="form-group">
                <label htmlFor="muscle-mass">Muscle Mass (kg)</label>
                <input type="number" id="muscle-mass" step="0.1" value={progressForm.muscleMass} onChange={upd('muscleMass')} required />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="chest">Chest (cm)</label>
                <input type="number" id="chest" step="0.1" value={progressForm.chest} onChange={upd('chest')} required />
              </div>
              <div className="form-group">
                <label htmlFor="waist">Waist (cm)</label>
                <input type="number" id="waist" step="0.1" value={progressForm.waist} onChange={upd('waist')} required />
              </div>
              <div className="form-group">
                <label htmlFor="hips">Hips (cm)</label>
                <input type="number" id="hips" step="0.1" value={progressForm.hips} onChange={upd('hips')} required />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="arms">Arms (cm)</label>
                <input type="number" id="arms" step="0.1" value={progressForm.arms} onChange={upd('arms')} required />
              </div>
              <div className="form-group">
                <label htmlFor="thighs">Thighs (cm)</label>
                <input type="number" id="thighs" step="0.1" value={progressForm.thighs} onChange={upd('thighs')} required />
              </div>
            </div>
            <div className="form-group">
              <label htmlFor="progress-notes">Notes</label>
              <textarea id="progress-notes" placeholder="Progress notes..." value={progressForm.notes} onChange={upd('notes')}></textarea>
            </div>
            <div className="form-row">
              <button type="submit" className="btn"><i className="fas fa-save"></i> Save Progress</button>
              <button type="button" id="cancel-progress" className="btn btn-outline" onClick={() => setShowForm(false)}>Cancel</button>
            </div>
          </form>
        )}

        {latestProgress && (
          <div id="progress-data" className="progress-display">
            <div className="progress-card">
              <div className="progress-value">{latestProgress.weight}kg</div>
              <div className="progress-label">Weight</div>
            </div>
            <div className="progress-card">
              <div className="progress-value">{latestProgress.bodyFat}%</div>
              <div className="progress-label">Body Fat</div>
            </div>
            <div className="progress-card">
              <div className="progress-value">{latestProgress.muscleMass}kg</div>
              <div className="progress-label">Muscle Mass</div>
            </div>
            {latestProgress.measurements?.chest && (
              <div className="progress-card">
                <div className="progress-value">{latestProgress.measurements.chest}cm</div>
                <div className="progress-label">Chest</div>
              </div>
            )}
            {latestProgress.measurements?.waist && (
              <div className="progress-card">
                <div className="progress-value">{latestProgress.measurements.waist}cm</div>
                <div className="progress-label">Waist</div>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-header">
          <div className="card-title"><i className="fas fa-chart-line"></i> Progress Chart</div>
          <div className="card-actions">
            <button className="btn" id="export-chart-btn" onClick={() => {
              const canvas = document.getElementById('progress-chart')
              if (canvas) {
                const a = document.createElement('a')
                a.href = canvas.toDataURL('image/png')
                a.download = 'progress-chart.png'
                a.click()
              }
            }}>
              <i className="fas fa-image"></i> Export Chart
            </button>
          </div>
        </div>
        <div className="chart-container">
          <canvas id="progress-chart"></canvas>
        </div>
      </div>

      <Toast toast={toast} />
    </>
  )
}

export default function Reports() {
  return <ProtectedLayout><ReportsContent /></ProtectedLayout>
}
