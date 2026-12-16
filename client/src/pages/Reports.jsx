import { useState, useEffect, useCallback } from 'react'
import { Line } from 'react-chartjs-2'
import { AnimatePresence, motion } from 'framer-motion'
import {
  BarChart3,
  FileSpreadsheet,
  Printer,
  Image as ImageIcon,
  Plus,
  Trash2,
  Scale,
  Save,
  Loader2
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import ProtectedLayout from '../components/ProtectedLayout'
import PageHeader from '../components/PageHeader'
import '../components/ChartConfig'
import { getChartOptions } from '../components/ChartConfig'
import { TideParallax, TideHorizonDivider, TideReveal } from '../components/TideScroll'
import { SpotlightCard, SegmentedControl, AnimatedNumber } from '../components/MotionPrimitives'
import { useToast, Toast } from '../utils/toast'

const PERIOD_OPTIONS = [
  { value: '7', label: '7 Days' },
  { value: '30', label: '30 Days' },
  { value: '90', label: '90 Days' }
]

const REPORT_TYPES = [
  { value: 'progress', label: 'Body Metrics' },
  { value: 'workouts', label: 'Workout Burn' },
  { value: 'hydration', label: 'Hydration' }
]

function ReportsContent() {
  const { token } = useAuth()
  const { isDark } = useTheme()
  const { toast, showToast } = useToast()

  const [periodDays, setPeriodDays] = useState('30')
  const [reportType, setReportType] = useState('progress')
  const [progressList, setProgressList] = useState([])
  const [progressStats, setProgressStats] = useState([])
  const [workouts, setWorkouts] = useState([])
  const [hydration, setHydration] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [progressForm, setProgressForm] = useState({
    weight: '',
    bodyFat: '',
    muscleMass: '',
    chest: '',
    waist: '',
    hips: '',
    arms: '',
    thighs: '',
    notes: ''
  })

  const fetchAllReportData = useCallback(async () => {
    if (!token) return
    try {
      const [pListRes, pStatsRes, wRes, hRes] = await Promise.all([
        fetch('/api/progress', { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`/api/progress/stats?days=${periodDays}`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`/api/workouts?days=${periodDays}`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`/api/hydration/gethydra?limit=${periodDays}`, { headers: { Authorization: `Bearer ${token}` } })
      ])

      const [pListJson, pStatsJson, wJson, hJson] = await Promise.all([
        pListRes.json(),
        pStatsRes.json(),
        wRes.json(),
        hRes.json()
      ])

      if (pListJson.success) setProgressList(pListJson.data || [])
      if (pStatsJson.success) setProgressStats(pStatsJson.data || [])
      if (wJson.success) setWorkouts(wJson.data || [])
      if (hJson.success) setHydration((hJson.data || []).slice().reverse())
    } catch {
      showToast('Failed to load report analytics', 'error')
    }
  }, [token, periodDays, showToast])

  useEffect(() => {
    fetchAllReportData()
    const onRefresh = () => fetchAllReportData()
    window.addEventListener('trackbuddy:data-updated', onRefresh)
    return () => window.removeEventListener('trackbuddy:data-updated', onRefresh)
  }, [fetchAllReportData])

  async function handleProgressSubmit(e) {
    e.preventDefault()
    setSaving(true)

    const optNum = (val) => (val !== '' && !Number.isNaN(Number(val)) ? parseFloat(val) : undefined)

    try {
      const res = await fetch('/api/progress', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          weight: parseFloat(progressForm.weight),
          bodyFat: optNum(progressForm.bodyFat),
          muscleMass: optNum(progressForm.muscleMass),
          measurements: {
            chest: optNum(progressForm.chest),
            waist: optNum(progressForm.waist),
            hips: optNum(progressForm.hips),
            arms: optNum(progressForm.arms),
            thighs: optNum(progressForm.thighs)
          },
          notes: progressForm.notes
        })
      })
      const data = await res.json()
      if (data.success) {
        showToast('Body check-in saved!', 'success')
        setShowForm(false)
        setProgressForm({
          weight: '',
          bodyFat: '',
          muscleMass: '',
          chest: '',
          waist: '',
          hips: '',
          arms: '',
          thighs: '',
          notes: ''
        })
        await fetchAllReportData()
      } else {
        showToast(data.message || 'Failed to save progress', 'error')
      }
    } catch {
      showToast('Error saving progress', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function deleteProgress(id) {
    try {
      const res = await fetch(`/api/progress/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      })
      const json = await res.json()
      if (json.success) {
        showToast('Progress entry removed', 'info')
        await fetchAllReportData()
      }
    } catch {
      showToast('Failed to delete entry', 'error')
    }
  }

  function exportCSV() {
    const rows = [
      ['--- BODY PROGRESS ---'],
      ['Date', 'Weight (kg)', 'Body Fat (%)', 'Muscle Mass (kg)', 'Notes'],
      ...progressList.map(p => [
        new Date(p.date || p.createdAt).toLocaleDateString(),
        p.weight,
        p.bodyFat ?? '',
        p.muscleMass ?? '',
        (p.notes || '').replace(/,/g, ';')
      ]),
      [],
      ['--- WORKOUTS ---'],
      ['Date', 'Workout', 'Type', 'Duration (min)', 'Calories Burned'],
      ...workouts.map(w => [
        new Date(w.date || w.createdAt).toLocaleDateString(),
        (w.name || '').replace(/,/g, ';'),
        w.type,
        w.duration,
        w.caloriesBurned
      ])
    ]

    const csv = rows.map(r => r.join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `trackbuddy-analytics-${periodDays}d.csv`
    a.click()
    showToast('Analytics CSV downloaded', 'success')
  }

  function exportChartPNG() {
    const canvas = document.querySelector('#report-chart-wrap canvas')
    if (canvas) {
      const a = document.createElement('a')
      a.href = canvas.toDataURL('image/png')
      a.download = `trackbuddy-${reportType}-chart.png`
      a.click()
      showToast('Chart PNG saved', 'success')
    }
  }

  const upd = (f) => (e) => setProgressForm(p => ({ ...p, [f]: e.target.value }))
  const latest = progressList[0]

  const buildChartData = () => {
    if (reportType === 'workouts') {
      const ordered = workouts.slice().reverse()
      return {
        labels: ordered.map(w => new Date(w.date || w.createdAt).toLocaleDateString()),
        datasets: [
          {
            label: 'Calories Burned',
            data: ordered.map(w => w.caloriesBurned),
            borderColor: isDark ? '#c8ff00' : '#111827',
            backgroundColor: isDark ? 'rgba(200, 255, 0, 0.14)' : 'rgba(17, 24, 39, 0.08)',
            tension: 0.35,
            fill: true
          },
          {
            label: 'Duration (min)',
            data: ordered.map(w => w.duration),
            borderColor: '#22d3ee',
            backgroundColor: 'rgba(34, 211, 238, 0.12)',
            tension: 0.35,
            fill: true
          }
        ]
      }
    }

    if (reportType === 'hydration') {
      return {
        labels: hydration.map(h => new Date(h.date).toLocaleDateString()),
        datasets: [
          {
            label: 'Water Glasses (250ml)',
            data: hydration.map(h => h.glasses),
            borderColor: '#22d3ee',
            backgroundColor: 'rgba(34, 211, 238, 0.16)',
            tension: 0.35,
            fill: true
          }
        ]
      }
    }

    return {
      labels: progressStats.map(p => new Date(p.date).toLocaleDateString()),
      datasets: [
        {
          label: 'Weight (kg)',
          data: progressStats.map(p => p.weight),
          borderColor: isDark ? '#c8ff00' : '#111827',
          backgroundColor: isDark ? 'rgba(200, 255, 0, 0.14)' : 'rgba(17, 24, 39, 0.08)',
          tension: 0.35,
          fill: true
        },
        {
          label: 'Body Fat (%)',
          data: progressStats.map(p => p.bodyFat),
          borderColor: '#fb7185',
          backgroundColor: 'rgba(251, 113, 133, 0.12)',
          tension: 0.35,
          fill: true
        },
        {
          label: 'Muscle Mass (kg)',
          data: progressStats.map(p => p.muscleMass),
          borderColor: '#34d399',
          backgroundColor: 'rgba(52, 211, 153, 0.12)',
          tension: 0.35,
          fill: true
        }
      ]
    }
  }

  const chartData = buildChartData()
  const hasChartPoints = chartData.labels.length > 0

  return (
    <>
      <PageHeader
        kicker="Executive Analytics"
        title="Reports &amp; Body Lab"
        subtitle="Longitudinal composition trends, training volume, and exports"
        actions={
          <>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => window.print()}>
              <Printer size={14} /> Print / PDF
            </button>
            <button type="button" className="btn btn-outline btn-sm" onClick={exportCSV}>
              <FileSpreadsheet size={14} /> CSV
            </button>
            <button type="button" className="btn btn-sm" onClick={exportChartPNG} disabled={!hasChartPoints}>
              <ImageIcon size={14} /> PNG
            </button>
          </>
        }
      />

      {/* Filter Controls + Chart */}
      <TideParallax offset={10} className="section-gap">
        <SpotlightCard hoverLift={false}>
          <div className="bento-two" style={{ marginBottom: '1.25rem' }}>
            <div>
              <label>Time Window</label>
              <SegmentedControl
                options={PERIOD_OPTIONS}
                value={periodDays}
                onChange={setPeriodDays}
                layoutId="report-period-pill"
              />
            </div>
            <div>
              <label>Telemetry Stream</label>
              <SegmentedControl
                options={REPORT_TYPES}
                value={reportType}
                onChange={setReportType}
                layoutId="report-type-pill"
              />
            </div>
          </div>

          <div className="card-header" style={{ marginBottom: '0.75rem' }}>
            <div className="card-title">
              <span className="card-title-icon"><BarChart3 size={15} /></span>
              {reportType === 'progress'
                ? 'Body Composition Timeline'
                : reportType === 'workouts'
                  ? 'Training Output Timeline'
                  : 'Hydration Consistency Timeline'}
            </div>
            <span className="badge badge-primary mono">Last {periodDays} days</span>
          </div>

          <div id="report-chart-wrap" className="chart-container">
            {!hasChartPoints ? (
              <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)' }}>
                No entries in this {periodDays}-day window yet. Log a check-in below to populate your chart.
              </div>
            ) : (
              <Line
                data={chartData}
                options={getChartOptions(isDark, { beginAtZero: reportType !== 'progress' })}
              />
            )}
          </div>
        </SpotlightCard>
      </TideParallax>

      <TideHorizonDivider />

      {/* Body Check-ins */}
      <TideReveal>
        <SpotlightCard accent="emerald" hoverLift={false}>
          <div className="card-header">
            <div className="card-title">
              <span className="card-title-icon"><Scale size={15} /></span>
              Body Check-Ins ({progressList.length})
            </div>
            <button type="button" className="btn btn-sm" onClick={() => setShowForm(v => !v)}>
              <Plus size={14} /> {showForm ? 'Close Form' : 'New Check-In'}
            </button>
          </div>

          <AnimatePresence>
            {showForm && (
              <motion.form
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                onSubmit={handleProgressSubmit}
                style={{ overflow: 'hidden', marginBottom: '1.5rem' }}
              >
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="weight">Weight (kg) *</label>
                    <input type="number" id="weight" step="0.1" min="20" value={progressForm.weight} onChange={upd('weight')} required />
                  </div>
                  <div className="form-group">
                    <label htmlFor="body-fat">Body Fat (%)</label>
                    <input type="number" id="body-fat" step="0.1" min="1" max="70" value={progressForm.bodyFat} onChange={upd('bodyFat')} />
                  </div>
                  <div className="form-group">
                    <label htmlFor="muscle-mass">Muscle Mass (kg)</label>
                    <input type="number" id="muscle-mass" step="0.1" min="5" value={progressForm.muscleMass} onChange={upd('muscleMass')} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="chest">Chest (cm)</label>
                    <input type="number" id="chest" step="0.1" value={progressForm.chest} onChange={upd('chest')} />
                  </div>
                  <div className="form-group">
                    <label htmlFor="waist">Waist (cm)</label>
                    <input type="number" id="waist" step="0.1" value={progressForm.waist} onChange={upd('waist')} />
                  </div>
                  <div className="form-group">
                    <label htmlFor="hips">Hips (cm)</label>
                    <input type="number" id="hips" step="0.1" value={progressForm.hips} onChange={upd('hips')} />
                  </div>
                  <div className="form-group">
                    <label htmlFor="arms">Arms (cm)</label>
                    <input type="number" id="arms" step="0.1" value={progressForm.arms} onChange={upd('arms')} />
                  </div>
                  <div className="form-group">
                    <label htmlFor="thighs">Thighs (cm)</label>
                    <input type="number" id="thighs" step="0.1" value={progressForm.thighs} onChange={upd('thighs')} />
                  </div>
                </div>
                <div className="form-group">
                  <label htmlFor="progress-notes">Notes</label>
                  <textarea id="progress-notes" placeholder="Morning fasted weigh-in..." value={progressForm.notes} onChange={upd('notes')} />
                </div>
                <button type="submit" className="btn" disabled={saving}>
                  {saving ? <><Loader2 size={15} className="spin-icon" /> Saving...</> : <><Save size={15} /> Save Check-In</>}
                </button>
              </motion.form>
            )}
          </AnimatePresence>

          {latest && (
            <div className="progress-display" style={{ marginBottom: '1.25rem' }}>
              <div className="progress-card">
                <div className="progress-value"><AnimatedNumber value={latest.weight} decimals={1} suffix=" kg" /></div>
                <div className="progress-label">Latest Weight</div>
              </div>
              {latest.bodyFat != null && (
                <div className="progress-card">
                  <div className="progress-value"><AnimatedNumber value={latest.bodyFat} decimals={1} suffix="%" /></div>
                  <div className="progress-label">Body Fat</div>
                </div>
              )}
              {latest.muscleMass != null && (
                <div className="progress-card">
                  <div className="progress-value"><AnimatedNumber value={latest.muscleMass} decimals={1} suffix=" kg" /></div>
                  <div className="progress-label">Muscle Mass</div>
                </div>
              )}
              {latest.measurements?.waist != null && (
                <div className="progress-card">
                  <div className="progress-value"><AnimatedNumber value={latest.measurements.waist} decimals={1} suffix=" cm" /></div>
                  <div className="progress-label">Waist</div>
                </div>
              )}
              {latest.measurements?.chest != null && (
                <div className="progress-card">
                  <div className="progress-value"><AnimatedNumber value={latest.measurements.chest} decimals={1} suffix=" cm" /></div>
                  <div className="progress-label">Chest</div>
                </div>
              )}
            </div>
          )}

          {progressList.length > 0 && (
            <ul className="tracker-list">
              {progressList.map(entry => (
                <li key={entry.id}>
                  <div>
                    <div style={{ fontWeight: 700 }} className="mono">
                      {entry.weight} kg
                      {entry.bodyFat != null ? ` • ${entry.bodyFat}% BF` : ''}
                      {entry.muscleMass != null ? ` • ${entry.muscleMass} kg muscle` : ''}
                    </div>
                    <div style={{ fontSize: '0.77rem', color: 'var(--text-secondary)' }}>
                      {new Date(entry.date || entry.createdAt).toLocaleDateString()}
                      {entry.notes ? ` — ${entry.notes}` : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="list-btn delete"
                    onClick={() => deleteProgress(entry.id)}
                    title="Delete check-in"
                  >
                    <Trash2 size={15} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </SpotlightCard>
      </TideReveal>

      <Toast toast={toast} />
    </>
  )
}

export default function Reports() {
  return (
    <ProtectedLayout>
      <ReportsContent />
    </ProtectedLayout>
  )
}
