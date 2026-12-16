import { useState, useEffect, useCallback } from 'react'
import { Doughnut } from 'react-chartjs-2'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Dumbbell,
  Plus,
  Minus,
  Trash2,
  Flame,
  Clock,
  Trophy,
  Zap,
  Sparkles,
  PieChart,
  Loader2,
  Save
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import ProtectedLayout from '../components/ProtectedLayout'
import PageHeader from '../components/PageHeader'
import '../components/ChartConfig'
import { getChartOptions } from '../components/ChartConfig'
import {
  TideParallax,
  TideHorizonDivider,
  TideReveal,
  TideStagger,
  TideStaggerItem
} from '../components/TideScroll'
import { SpotlightCard, AnimatedNumber, SegmentedControl } from '../components/MotionPrimitives'
import { useToast, Toast } from '../utils/toast'

const WORKOUT_TEMPLATES = [
  { icon: '🏃', name: 'Morning Run', type: 'cardio', duration: 30, caloriesBurned: 320, intensity: 'moderate', exercises: [] },
  {
    icon: '💪',
    name: 'Upper Body',
    type: 'strength',
    duration: 45,
    caloriesBurned: 260,
    intensity: 'high',
    exercises: [
      { name: 'Bench Press', sets: '4', reps: '8', weight: '60' },
      { name: 'Pull Ups', sets: '3', reps: '10', weight: '0' }
    ]
  },
  {
    icon: '🦵',
    name: 'Leg Day',
    type: 'strength',
    duration: 50,
    caloriesBurned: 340,
    intensity: 'high',
    exercises: [
      { name: 'Barbell Squats', sets: '4', reps: '10', weight: '80' },
      { name: 'Walking Lunges', sets: '3', reps: '12', weight: '20' }
    ]
  },
  { icon: '⚡', name: 'HIIT Blast', type: 'hiit', duration: 20, caloriesBurned: 290, intensity: 'high', exercises: [] },
  { icon: '🧘', name: 'Mobility Flow', type: 'flexibility', duration: 30, caloriesBurned: 120, intensity: 'low', exercises: [] },
  { icon: '🚴', name: 'Cycle Ride', type: 'cardio', duration: 60, caloriesBurned: 480, intensity: 'moderate', exercises: [] }
]

const TYPE_OPTIONS = [
  { value: 'strength', label: 'Strength' },
  { value: 'cardio', label: 'Cardio' },
  { value: 'hiit', label: 'HIIT' },
  { value: 'flexibility', label: 'Mobility' },
  { value: 'sports', label: 'Sports' }
]

const INTENSITY_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'moderate', label: 'Moderate' },
  { value: 'high', label: 'High' }
]

const FILTER_OPTIONS = [{ value: 'all', label: 'All' }, ...TYPE_OPTIONS]

function ExerciseRow({ exercise, index, onChange, onRemove, canRemove }) {
  return (
    <motion.div
      className="exercise-row"
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -14 }}
      transition={{ duration: 0.22 }}
    >
      <input
        type="text"
        placeholder="Exercise"
        className="exercise-name"
        value={exercise.name}
        onChange={e => onChange(index, 'name', e.target.value)}
      />
      <input
        type="number"
        placeholder="Sets"
        value={exercise.sets}
        onChange={e => onChange(index, 'sets', e.target.value)}
        min="1"
      />
      <input
        type="number"
        placeholder="Reps"
        value={exercise.reps}
        onChange={e => onChange(index, 'reps', e.target.value)}
        min="1"
      />
      <input
        type="number"
        placeholder="kg"
        value={exercise.weight}
        onChange={e => onChange(index, 'weight', e.target.value)}
        min="0"
        step="0.5"
      />
      {canRemove && (
        <button type="button" className="icon-btn" onClick={() => onRemove(index)} title="Remove">
          <Minus size={14} />
        </button>
      )}
    </motion.div>
  )
}

function FitnessContent() {
  const { token } = useAuth()
  const { isDark } = useTheme()
  const { toast, showToast } = useToast()

  const [workouts, setWorkouts] = useState([])
  const [stats, setStats] = useState(null)
  const [filterType, setFilterType] = useState('all')
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    name: '',
    type: 'strength',
    duration: '',
    intensity: 'moderate',
    caloriesBurned: '',
    notes: ''
  })
  const [exercises, setExercises] = useState([{ name: '', sets: '', reps: '', weight: '' }])

  const fetchWorkouts = useCallback(async () => {
    if (!token) return
    try {
      const [wRes, sRes] = await Promise.all([
        fetch('/api/workouts', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/workouts/stats', { headers: { Authorization: `Bearer ${token}` } })
      ])
      const [wJson, sJson] = await Promise.all([wRes.json(), sRes.json()])
      if (wJson.success) setWorkouts(wJson.data || [])
      if (sJson.success) setStats(sJson.data)
    } catch {
      showToast('Failed to load workouts', 'error')
    }
  }, [token, showToast])

  useEffect(() => {
    fetchWorkouts()
    const onRefresh = () => fetchWorkouts()
    window.addEventListener('trackbuddy:data-updated', onRefresh)
    return () => window.removeEventListener('trackbuddy:data-updated', onRefresh)
  }, [fetchWorkouts])

  function applyTemplate(tpl) {
    setForm(prev => ({
      ...prev,
      name: tpl.name,
      type: tpl.type,
      duration: String(tpl.duration),
      intensity: tpl.intensity,
      caloriesBurned: String(tpl.caloriesBurned)
    }))
    setExercises(
      tpl.exercises.length
        ? tpl.exercises.map(ex => ({ ...ex }))
        : [{ name: '', sets: '', reps: '', weight: '' }]
    )
    showToast(`Template "${tpl.name}" loaded`, 'info')
  }

  function updateExercise(index, field, value) {
    setExercises(prev => prev.map((ex, i) => (i === index ? { ...ex, [field]: value } : ex)))
  }

  function addExercise() {
    setExercises(prev => [...prev, { name: '', sets: '', reps: '', weight: '' }])
  }

  function removeExercise(index) {
    setExercises(prev => prev.filter((_, i) => i !== index))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)

    const workoutData = {
      name: form.name,
      type: form.type,
      duration: parseInt(form.duration, 10),
      intensity: form.intensity,
      caloriesBurned: form.caloriesBurned ? parseInt(form.caloriesBurned, 10) : undefined,
      exercises: exercises
        .filter(ex => ex.name.trim())
        .map(ex => ({
          name: ex.name.trim(),
          sets: ex.sets ? parseInt(ex.sets, 10) : undefined,
          reps: ex.reps ? parseInt(ex.reps, 10) : undefined,
          weight: ex.weight ? parseFloat(ex.weight) : 0
        })),
      notes: form.notes
    }

    try {
      const res = await fetch('/api/workouts', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(workoutData)
      })
      const data = await res.json()
      if (data.success) {
        showToast('Session logged!', 'success')
        setForm({ name: '', type: 'strength', duration: '', intensity: 'moderate', caloriesBurned: '', notes: '' })
        setExercises([{ name: '', sets: '', reps: '', weight: '' }])
        await fetchWorkouts()
      } else {
        showToast(data.message || 'Failed to save workout', 'error')
      }
    } catch {
      showToast('Failed to save workout', 'error')
    } finally {
      setLoading(false)
    }
  }

  async function deleteWorkout(id) {
    try {
      const res = await fetch(`/api/workouts/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      })
      const data = await res.json()
      if (data.success) {
        showToast('Workout removed', 'info')
        await fetchWorkouts()
      } else {
        showToast(data.message || 'Could not delete workout', 'error')
      }
    } catch {
      showToast('Failed to delete workout', 'error')
    }
  }

  const filteredWorkouts = filterType === 'all' ? workouts : workouts.filter(w => w.type === filterType)
  const overview = stats?.overview || {
    totalWorkouts: workouts.length,
    totalCaloriesBurned: workouts.reduce((s, w) => s + (w.caloriesBurned || 0), 0),
    maxCaloriesBurned: workouts.length ? Math.max(...workouts.map(w => w.caloriesBurned || 0)) : 0,
    maxDuration: workouts.length ? Math.max(...workouts.map(w => w.duration || 0)) : 0,
    streak: 0
  }

  const typeCounts = {}
  workouts.forEach(w => {
    const label = w.type.charAt(0).toUpperCase() + w.type.slice(1)
    typeCounts[label] = (typeCounts[label] || 0) + 1
  })
  const hasTypeData = Object.keys(typeCounts).length > 0

  const doughnutData = {
    labels: hasTypeData ? Object.keys(typeCounts) : ['No sessions yet'],
    datasets: [
      {
        data: hasTypeData ? Object.values(typeCounts) : [1],
        backgroundColor: hasTypeData
          ? ['#c8ff00', '#22d3ee', '#34d399', '#fb7185', '#fbbf24']
          : ['rgba(156, 163, 175, 0.2)'],
        borderWidth: 0
      }
    ]
  }

  return (
    <>
      <PageHeader
        kicker="Training Telemetry"
        title="Fitness Studio"
        subtitle="Build sessions from templates, log progressive overload, and track records"
      />

      {/* Personal Records Strip */}
      <TideStagger className="bento-kpi-grid">
        <TideStaggerItem>
          <SpotlightCard accent="ember">
            <div className="kpi-top">
              <span className="kpi-label">Best Burn</span>
              <span className="kpi-badge ember"><Flame size={16} /></span>
            </div>
            <div className="kpi-value"><AnimatedNumber value={overview.maxCaloriesBurned} suffix=" cal" /></div>
            <div className="kpi-foot"><span>Single-session peak</span></div>
          </SpotlightCard>
        </TideStaggerItem>
        <TideStaggerItem>
          <SpotlightCard accent="cyan">
            <div className="kpi-top">
              <span className="kpi-label">Peak Duration</span>
              <span className="kpi-badge cyan"><Clock size={16} /></span>
            </div>
            <div className="kpi-value"><AnimatedNumber value={overview.maxDuration} suffix="m" /></div>
            <div className="kpi-foot"><span>Longest workout</span></div>
          </SpotlightCard>
        </TideStaggerItem>
        <TideStaggerItem>
          <SpotlightCard accent="emerald">
            <div className="kpi-top">
              <span className="kpi-label">Total Volume</span>
              <span className="kpi-badge emerald"><Trophy size={16} /></span>
            </div>
            <div className="kpi-value"><AnimatedNumber value={overview.totalWorkouts} /></div>
            <div className="kpi-foot">
              <span className="mono">{overview.totalCaloriesBurned.toLocaleString()} cal</span>
              <span>all time</span>
            </div>
          </SpotlightCard>
        </TideStaggerItem>
        <TideStaggerItem>
          <SpotlightCard accent="volt">
            <div className="kpi-top">
              <span className="kpi-label">Active Streak</span>
              <span className="kpi-badge volt"><Zap size={16} /></span>
            </div>
            <div className="kpi-value"><AnimatedNumber value={overview.streak} suffix="d" /></div>
            <div className="kpi-foot"><span>Consecutive days</span></div>
          </SpotlightCard>
        </TideStaggerItem>
      </TideStagger>

      {/* Quick Templates */}
      <TideParallax offset={10} className="section-gap">
        <SpotlightCard hoverLift={false}>
          <div className="card-header">
            <div className="card-title">
              <span className="card-title-icon"><Sparkles size={15} /></span>
              Preset Templates
            </div>
            <span className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
              Tap to prefill builder
            </span>
          </div>
          <div className="template-grid">
            {WORKOUT_TEMPLATES.map(tpl => (
              <motion.button
                key={tpl.name}
                type="button"
                className="template-card"
                onClick={() => applyTemplate(tpl)}
                whileHover={{ y: -3, scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
              >
                <div className="template-icon">{tpl.icon}</div>
                <div className="template-name">{tpl.name}</div>
                <div className="template-desc mono">{tpl.duration}m • {tpl.caloriesBurned} cal</div>
              </motion.button>
            ))}
          </div>
        </SpotlightCard>
      </TideParallax>

      <TideHorizonDivider />

      {/* Split Studio: Left Builder + Right Log & Chart */}
      <div className="bento-asymmetric-rev">
        <TideReveal delay={0.04}>
          <SpotlightCard hoverLift={false}>
            <div className="card-header">
              <div className="card-title">
                <span className="card-title-icon"><Dumbbell size={15} /></span>
                Session Builder
              </div>
            </div>

            <form id="workout-form" onSubmit={handleSubmit}>
              <div className="form-group">
                <label htmlFor="workout-name">Workout Title</label>
                <input
                  type="text"
                  id="workout-name"
                  placeholder="e.g., Push Hypertrophy"
                  value={form.name}
                  onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                  required
                />
              </div>

              <div className="form-group">
                <label>Discipline</label>
                <SegmentedControl
                  options={TYPE_OPTIONS}
                  value={form.type}
                  onChange={val => setForm(p => ({ ...p, type: val }))}
                  layoutId="builder-type-pill"
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="workout-duration">Minutes</label>
                  <input
                    type="number"
                    id="workout-duration"
                    min="1"
                    max="480"
                    placeholder="45"
                    value={form.duration}
                    onChange={e => setForm(p => ({ ...p, duration: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="calories-burned">Calories (auto if empty)</label>
                  <input
                    type="number"
                    id="calories-burned"
                    min="1"
                    placeholder="Auto MET"
                    value={form.caloriesBurned}
                    onChange={e => setForm(p => ({ ...p, caloriesBurned: e.target.value }))}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Intensity</label>
                <SegmentedControl
                  options={INTENSITY_OPTIONS}
                  value={form.intensity}
                  onChange={val => setForm(p => ({ ...p, intensity: val }))}
                  layoutId="builder-intensity-pill"
                />
              </div>

              <div className="form-group">
                <label>Exercises</label>
                <AnimatePresence>
                  {exercises.map((ex, i) => (
                    <ExerciseRow
                      key={i}
                      exercise={ex}
                      index={i}
                      onChange={updateExercise}
                      onRemove={removeExercise}
                      canRemove={exercises.length > 1}
                    />
                  ))}
                </AnimatePresence>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  style={{ marginTop: '0.4rem' }}
                  onClick={addExercise}
                >
                  <Plus size={14} /> Add Exercise
                </button>
              </div>

              <div className="form-group">
                <label htmlFor="workout-notes">Notes</label>
                <textarea
                  id="workout-notes"
                  placeholder="RPE, PR highlights, recovery..."
                  value={form.notes}
                  onChange={e => setForm(p => ({ ...p, notes: e.target.value }))}
                />
              </div>

              <button type="submit" className="btn" style={{ width: '100%' }} disabled={loading}>
                {loading ? <><Loader2 size={16} className="spin-icon" /> Saving...</> : <><Save size={16} /> Log Workout</>}
              </button>
            </form>
          </SpotlightCard>
        </TideReveal>

        <div style={{ display: 'grid', gap: '1.25rem', alignContent: 'start' }}>
          <TideReveal delay={0.08}>
            <SpotlightCard accent="cyan" hoverLift={false}>
              <div className="card-header">
                <div className="card-title">
                  <span className="card-title-icon"><PieChart size={15} /></span>
                  Discipline Mix
                </div>
                <span className="badge badge-primary mono">{workouts.length} total</span>
              </div>
              <div className="chart-container" style={{ height: '220px' }}>
                <Doughnut data={doughnutData} options={getChartOptions(isDark, { noScales: true })} />
              </div>
            </SpotlightCard>
          </TideReveal>

          <TideReveal delay={0.12}>
            <SpotlightCard hoverLift={false}>
              <div className="card-header">
                <div className="card-title">Training Log ({filteredWorkouts.length})</div>
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <SegmentedControl
                  options={FILTER_OPTIONS}
                  value={filterType}
                  onChange={setFilterType}
                  layoutId="fitness-filter-pill"
                />
              </div>

              {filteredWorkouts.length === 0 ? (
                <p style={{ textAlign: 'center', padding: '1.8rem 1rem', color: 'var(--text-secondary)' }}>
                  No workouts in this filter yet.
                </p>
              ) : (
                <ul id="workout-list" className="tracker-list">
                  <AnimatePresence>
                    {filteredWorkouts.map(item => {
                      const id = item.id || item._id
                      const date = item.date ? new Date(item.date).toLocaleDateString() : 'Today'
                      const exSummary = item.exercises?.length
                        ? item.exercises.map(ex => `${ex.name}${ex.sets ? ` (${ex.sets}×${ex.reps || '-'})` : ''}`).join(', ')
                        : ''

                      return (
                        <motion.li
                          key={id}
                          layout
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, x: -18 }}
                        >
                          <div style={{ flex: 1 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                              <span style={{ fontWeight: 700 }}>{item.name}</span>
                              <span className="badge badge-primary" style={{ textTransform: 'capitalize' }}>{item.type}</span>
                            </div>
                            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                              {item.duration} min • {item.intensity} • {date}
                            </div>
                            {exSummary && (
                              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                                {exSummary}
                              </div>
                            )}
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                            <span className="mono" style={{ fontWeight: 700, color: 'var(--emerald)' }}>
                              {item.caloriesBurned} cal
                            </span>
                            <button
                              type="button"
                              className="list-btn delete"
                              onClick={() => deleteWorkout(id)}
                              title="Delete workout"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </motion.li>
                      )
                    })}
                  </AnimatePresence>
                </ul>
              )}
            </SpotlightCard>
          </TideReveal>
        </div>
      </div>

      <Toast toast={toast} />
    </>
  )
}

export default function Fitness() {
  return (
    <ProtectedLayout>
      <FitnessContent />
    </ProtectedLayout>
  )
}
