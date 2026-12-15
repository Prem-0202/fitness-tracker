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
import { TideParallax, TideReveal, TideStagger, TideStaggerItem } from '../components/TideScroll'
import { SpotlightCard, AnimatedNumber, SegmentedControl } from '../components/MotionPrimitives'
import { useToast, Toast } from '../utils/toast'

const WORKOUT_TEMPLATES = [
  { icon: '🏃', name: 'Morning Run', type: 'cardio', duration: 30, caloriesBurned: 320, intensity: 'moderate', exercises: [] },
  {
    icon: '💪',
    name: 'Upper Body Power',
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
  { icon: '🧘', name: 'Mobility & Yoga', type: 'flexibility', duration: 30, caloriesBurned: 120, intensity: 'low', exercises: [] },
  { icon: '🚴', name: 'Endurance Cycle', type: 'cardio', duration: 60, caloriesBurned: 480, intensity: 'moderate', exercises: [] }
]

const FILTER_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'strength', label: 'Strength' },
  { value: 'cardio', label: 'Cardio' },
  { value: 'hiit', label: 'HIIT' },
  { value: 'flexibility', label: 'Flexibility' },
  { value: 'sports', label: 'Sports' }
]

function ExerciseRow({ exercise, index, onChange, onRemove, canRemove }) {
  return (
    <motion.div
      className="exercise-row"
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -16 }}
      transition={{ duration: 0.25 }}
    >
      <input
        type="text"
        placeholder="Exercise name"
        className="exercise-name"
        value={exercise.name}
        onChange={e => onChange(index, 'name', e.target.value)}
      />
      <input
        type="number"
        placeholder="Sets"
        className="exercise-sets"
        value={exercise.sets}
        onChange={e => onChange(index, 'sets', e.target.value)}
        min="1"
      />
      <input
        type="number"
        placeholder="Reps"
        className="exercise-reps"
        value={exercise.reps}
        onChange={e => onChange(index, 'reps', e.target.value)}
        min="1"
      />
      <input
        type="number"
        placeholder="Weight (kg)"
        className="exercise-weight"
        value={exercise.weight}
        onChange={e => onChange(index, 'weight', e.target.value)}
        min="0"
        step="0.5"
      />
      {canRemove && (
        <button
          type="button"
          className="icon-btn"
          onClick={() => onRemove(index)}
          title="Remove exercise"
        >
          <Minus size={15} />
        </button>
      )}
    </motion.div>
  )
}

function FitnessContent({ onOpenMenu }) {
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
      const wJson = await wRes.json()
      const sJson = await sRes.json()
      if (wJson.success) setWorkouts(wJson.data || [])
      if (sJson.success) setStats(sJson.data)
    } catch {
      showToast('Failed to load workouts', 'error')
    }
  }, [token, showToast])

  useEffect(() => {
    fetchWorkouts()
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
    showToast(`Applied "${tpl.name}" template`, 'info')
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
        showToast('Workout saved to Prisma DB!', 'success')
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
        showToast('Workout deleted', 'info')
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
          ? ['#6366f1', '#06b6d4', '#10b981', '#f59e0b', '#ec4899']
          : ['rgba(148, 163, 184, 0.25)'],
        borderWidth: 0
      }
    ]
  }

  return (
    <>
      <PageHeader
        title="Fitness Studio"
        subtitle="Templates, training logs, and personal records"
        onMenuClick={onOpenMenu}
      />

      {/* Personal Records Summary */}
      <TideStagger className="dashboard-grid">
        <TideStaggerItem>
          <SpotlightCard accent="indigo">
            <div className="stat-top-bar indigo" />
            <div className="stat-header">
              <div className="stat-title">Best Session Burn</div>
              <div className="stat-icon indigo"><Flame size={18} /></div>
            </div>
            <div className="stat-value"><AnimatedNumber value={overview.maxCaloriesBurned} suffix=" cal" /></div>
            <div className="stat-change">Personal single-session record</div>
          </SpotlightCard>
        </TideStaggerItem>
        <TideStaggerItem>
          <SpotlightCard accent="cyan">
            <div className="stat-top-bar cyan" />
            <div className="stat-header">
              <div className="stat-title">Longest Session</div>
              <div className="stat-icon cyan"><Clock size={18} /></div>
            </div>
            <div className="stat-value"><AnimatedNumber value={overview.maxDuration} suffix="m" /></div>
            <div className="stat-change">Peak endurance duration</div>
          </SpotlightCard>
        </TideStaggerItem>
        <TideStaggerItem>
          <SpotlightCard accent="emerald">
            <div className="stat-top-bar emerald" />
            <div className="stat-header">
              <div className="stat-title">Total Sessions</div>
              <div className="stat-icon emerald"><Trophy size={18} /></div>
            </div>
            <div className="stat-value"><AnimatedNumber value={overview.totalWorkouts} /></div>
            <div className="stat-change up">
              Total: <span className="mono">{overview.totalCaloriesBurned.toLocaleString()}</span> cal burned
            </div>
          </SpotlightCard>
        </TideStaggerItem>
        <TideStaggerItem>
          <SpotlightCard accent="amber">
            <div className="stat-top-bar amber" />
            <div className="stat-header">
              <div className="stat-title">Active Streak</div>
              <div className="stat-icon amber"><Zap size={18} /></div>
            </div>
            <div className="stat-value"><AnimatedNumber value={overview.streak} suffix="d" /></div>
            <div className="stat-change">Consecutive training days</div>
          </SpotlightCard>
        </TideStaggerItem>
      </TideStagger>

      {/* Quick Templates */}
      <TideParallax offset={10} className="section-gap">
        <SpotlightCard hoverLift={false}>
          <div className="card-header">
            <div className="card-title">
              <span className="card-title-icon"><Sparkles size={16} /></span>
              Quick Workout Templates
            </div>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Click a preset to auto-fill</span>
          </div>
          <div className="template-grid">
            {WORKOUT_TEMPLATES.map((tpl) => (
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

      {/* Log Workout Form */}
      <TideReveal className="section-gap">
        <SpotlightCard hoverLift={false}>
          <div className="card-header">
            <div className="card-title">
              <span className="card-title-icon"><Dumbbell size={16} /></span>
              Log Workout Session
            </div>
          </div>

          <form id="workout-form" onSubmit={handleSubmit}>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="workout-name">Workout Name</label>
                <input
                  type="text"
                  id="workout-name"
                  placeholder="e.g., Upper Body Hypertrophy"
                  value={form.name}
                  onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="workout-type">Type</label>
                <select
                  id="workout-type"
                  value={form.type}
                  onChange={e => setForm(p => ({ ...p, type: e.target.value }))}
                  required
                >
                  <option value="strength">Strength</option>
                  <option value="cardio">Cardio</option>
                  <option value="hiit">HIIT</option>
                  <option value="flexibility">Flexibility</option>
                  <option value="sports">Sports</option>
                </select>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="workout-duration">Duration (minutes)</label>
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
                <label htmlFor="workout-intensity">Intensity</label>
                <select
                  id="workout-intensity"
                  value={form.intensity}
                  onChange={e => setForm(p => ({ ...p, intensity: e.target.value }))}
                >
                  <option value="low">Low</option>
                  <option value="moderate">Moderate</option>
                  <option value="high">High</option>
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="calories-burned">Calories Burned (optional auto-calc)</label>
                <input
                  type="number"
                  id="calories-burned"
                  min="1"
                  placeholder="Auto if blank"
                  value={form.caloriesBurned}
                  onChange={e => setForm(p => ({ ...p, caloriesBurned: e.target.value }))}
                />
              </div>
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
                style={{ marginTop: '0.45rem' }}
                onClick={addExercise}
              >
                <Plus size={14} /> Add Exercise
              </button>
            </div>

            <div className="form-group">
              <label htmlFor="workout-notes">Session Notes</label>
              <textarea
                id="workout-notes"
                placeholder="How did the session feel? PRs, recovery, energy..."
                value={form.notes}
                onChange={e => setForm(p => ({ ...p, notes: e.target.value }))}
              />
            </div>

            <button type="submit" className="btn" disabled={loading}>
              {loading ? <><Loader2 size={16} /> Saving...</> : <><Save size={16} /> Save Workout</>}
            </button>
          </form>
        </SpotlightCard>
      </TideReveal>

      {/* History + Chart */}
      <div className="bento-asymmetric">
        <TideReveal delay={0.05}>
          <SpotlightCard hoverLift={false}>
            <div className="card-header">
              <div className="card-title">
                <span className="card-title-icon"><Dumbbell size={16} /></span>
                Training Log ({filteredWorkouts.length})
              </div>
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
              <p style={{ textAlign: 'center', padding: '2rem 1rem', color: 'var(--text-secondary)' }}>
                No workouts logged in this category yet.
              </p>
            ) : (
              <ul id="workout-list" className="tracker-list">
                <AnimatePresence>
                  {filteredWorkouts.map((item) => {
                    const id = item.id || item._id
                    const date = item.date ? new Date(item.date).toLocaleDateString() : 'Today'
                    const exSummary = item.exercises?.length
                      ? item.exercises.map(ex => `${ex.name}${ex.sets ? ` (${ex.sets}×${ex.reps || '-'})` : ''}`).join(', ')
                      : ''

                    return (
                      <motion.li
                        key={id}
                        layout
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                      >
                        <div style={{ flex: 1 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                            <span style={{ fontWeight: 700 }}>{item.name}</span>
                            <span className="badge badge-primary" style={{ textTransform: 'capitalize' }}>{item.type}</span>
                          </div>
                          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                            {item.duration} min • {item.intensity} • {date}
                          </div>
                          {exSummary && (
                            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                              {exSummary}
                            </div>
                          )}
                          {item.notes && (
                            <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', fontStyle: 'italic', marginTop: '0.2rem' }}>
                              {item.notes}
                            </div>
                          )}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                          <span className="mono" style={{ fontWeight: 700, color: 'var(--success)' }}>
                            {item.caloriesBurned} cal
                          </span>
                          <button
                            type="button"
                            className="list-btn delete"
                            onClick={() => deleteWorkout(id)}
                            title="Delete workout"
                          >
                            <Trash2 size={16} />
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

        <TideReveal delay={0.1}>
          <SpotlightCard accent="cyan" hoverLift={false}>
            <div className="card-header">
              <div className="card-title">
                <span className="card-title-icon"><PieChart size={16} /></span>
                Training Distribution
              </div>
            </div>
            <div className="chart-container">
              <Doughnut
                data={doughnutData}
                options={getChartOptions(isDark, { noScales: true })}
              />
            </div>
          </SpotlightCard>
        </TideReveal>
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
