import { useState, useEffect, useRef } from 'react'
import { useAuth } from '../context/AuthContext'
import ProtectedLayout from '../components/ProtectedLayout'
import PageHeader from '../components/PageHeader'
import { useToast, Toast } from '../utils/toast'

function ExerciseRow({ exercise, index, onChange, onRemove, canRemove }) {
  return (
    <div className="exercise-row">
      <input
        type="text"
        placeholder="Exercise name"
        className="exercise-name"
        value={exercise.name}
        onChange={e => onChange(index, 'name', e.target.value)}
        required
      />
      <input
        type="number"
        placeholder="Sets"
        className="exercise-sets"
        value={exercise.sets}
        onChange={e => onChange(index, 'sets', e.target.value)}
        min="1" required
      />
      <input
        type="number"
        placeholder="Reps"
        className="exercise-reps"
        value={exercise.reps}
        onChange={e => onChange(index, 'reps', e.target.value)}
        min="1" required
      />
      <input
        type="number"
        placeholder="Weight (kg)"
        className="exercise-weight"
        value={exercise.weight}
        onChange={e => onChange(index, 'weight', e.target.value)}
        min="0" step="0.5"
      />
      {canRemove && (
        <button type="button" className="btn btn-outline" style={{ padding: '0.5rem' }} onClick={() => onRemove(index)}>
          <i className="fas fa-minus"></i>
        </button>
      )}
    </div>
  )
}

function FitnessContent() {
  const { token } = useAuth()
  const { toast, showToast } = useToast()
  const chartRef = useRef(null)

  const [workouts, setWorkouts] = useState([])
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    name: '', type: 'strength', duration: '', intensity: 'moderate', caloriesBurned: '', notes: ''
  })
  const [exercises, setExercises] = useState([{ name: '', sets: '', reps: '', weight: '' }])

  useEffect(() => {
    fetchWorkouts()
  }, [])

  useEffect(() => {
    const ctx = document.getElementById('activity-chart')
    if (!ctx || !window.Chart) return
    if (chartRef.current) chartRef.current.destroy()

    chartRef.current = new window.Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['Cardio', 'Strength', 'Flexibility', 'Rest'],
        datasets: [{ data: [30, 25, 15, 30], backgroundColor: ['#6366f1', '#06b6d4', '#10b981', '#f59e0b'] }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { labels: { color: '#f8fafc' } } }
      }
    })

    return () => { if (chartRef.current) chartRef.current.destroy() }
  }, [])

  async function fetchWorkouts() {
    try {
      const res = await fetch('/api/workouts', { headers: { Authorization: `Bearer ${token}` } })
      const data = await res.json()
      if (data.success) {
        setWorkouts(data.data)
        const totalBurned = data.data.reduce((s, w) => s + (w.caloriesBurned || 0), 0)
        localStorage.setItem('totalBurned', totalBurned)
      }
    } catch {
      const stored = localStorage.getItem('workoutItems')
      if (stored) setWorkouts(JSON.parse(stored))
    }
  }

  function updateExercise(index, field, value) {
    setExercises(prev => prev.map((ex, i) => i === index ? { ...ex, [field]: value } : ex))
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
      duration: parseInt(form.duration),
      intensity: form.intensity,
      caloriesBurned: parseInt(form.caloriesBurned),
      exercises: exercises.filter(ex => ex.name && ex.sets && ex.reps).map(ex => ({
        name: ex.name, sets: parseInt(ex.sets), reps: parseInt(ex.reps), weight: parseFloat(ex.weight) || 0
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
        showToast('Workout saved!', 'success')
        await fetchWorkouts()
        setForm({ name: '', type: 'strength', duration: '', intensity: 'moderate', caloriesBurned: '', notes: '' })
        setExercises([{ name: '', sets: '', reps: '', weight: '' }])
      } else {
        showToast(data.message || 'Failed to save workout', 'error')
      }
    } catch {
      showToast('Failed to save workout', 'error')
    } finally {
      setLoading(false)
    }
  }

  async function deleteWorkout(id, index) {
    if (!confirm('Delete this workout?')) return
    try {
      if (id && id !== 'undefined') {
        const res = await fetch(`/api/workouts/${id}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` }
        })
        const data = await res.json()
        if (data.success) await fetchWorkouts()
      } else {
        setWorkouts(prev => prev.filter((_, i) => i !== index))
      }
    } catch {
      showToast('Failed to delete workout', 'error')
    }
  }

  const totalBurned = workouts.reduce((s, w) => s + (w.caloriesBurned || 0), 0)

  return (
    <>
      <PageHeader title="Fitness Tracker" />

      <div className="card">
        <div className="card-header">
          <div className="card-title"><i className="fas fa-running"></i> Workout Tracker</div>
        </div>
        <form id="workout-form" onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="workout-name">Workout Name</label>
              <input type="text" id="workout-name" placeholder="e.g., Upper Body Strength" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} required />
            </div>
            <div className="form-group">
              <label htmlFor="workout-type">Type</label>
              <select id="workout-type" value={form.type} onChange={e => setForm(p => ({ ...p, type: e.target.value }))} required>
                <option value="strength">Strength</option>
                <option value="cardio">Cardio</option>
                <option value="flexibility">Flexibility</option>
                <option value="sports">Sports</option>
              </select>
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="workout-duration">Duration (minutes)</label>
              <input type="number" id="workout-duration" min="1" value={form.duration} onChange={e => setForm(p => ({ ...p, duration: e.target.value }))} required />
            </div>
            <div className="form-group">
              <label htmlFor="workout-intensity">Intensity</label>
              <select id="workout-intensity" value={form.intensity} onChange={e => setForm(p => ({ ...p, intensity: e.target.value }))} required>
                <option value="low">Low</option>
                <option value="moderate">Moderate</option>
                <option value="high">High</option>
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="calories-burned">Calories Burned</label>
              <input type="number" id="calories-burned" min="1" value={form.caloriesBurned} onChange={e => setForm(p => ({ ...p, caloriesBurned: e.target.value }))} required />
            </div>
          </div>

          <div className="form-group">
            <label>Exercises</label>
            <div id="exercises-container">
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
            </div>
            <button type="button" id="add-exercise" className="btn btn-outline" style={{ marginTop: '0.5rem' }} onClick={addExercise}>
              <i className="fas fa-plus"></i> Add Exercise
            </button>
          </div>

          <div className="form-group">
            <label htmlFor="workout-notes">Notes (optional)</label>
            <textarea id="workout-notes" placeholder="Any additional notes about your workout..." value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))}></textarea>
          </div>

          <button type="submit" className="btn" disabled={loading}>
            {loading ? <><i className="fas fa-spinner fa-spin"></i> Saving...</> : <><i className="fas fa-save"></i> Save Workout</>}
          </button>
        </form>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="card-title"><i className="fas fa-list"></i> Recent Workouts</div>
        </div>
        <ul id="workout-list" className="tracker-list">
          {workouts.map((item, i) => {
            const calories = item.caloriesBurned || item.calories || 0
            const date = item.date ? new Date(item.date).toLocaleDateString() : 'Today'
            const exerciseSummary = item.exercises?.map(ex => `${ex.name} (${ex.sets}x${ex.reps})`).join(', ')
            return (
              <li key={item._id || i}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600 }}>{item.name || 'Workout'}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--gray)' }}>
                    {item.type} • {item.duration} min • {item.intensity} • {date}
                  </div>
                  {exerciseSummary && <div style={{ fontSize: '0.75rem', color: 'var(--gray)', marginTop: '0.25rem' }}>{exerciseSummary}</div>}
                  {item.notes && <div style={{ fontSize: '0.75rem', color: 'var(--gray)', fontStyle: 'italic' }}>{item.notes}</div>}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <span style={{ fontWeight: 600, color: 'var(--success)' }}>{calories} cal</span>
                  <button className="list-btn delete" onClick={() => deleteWorkout(item._id, i)}>
                    <i className="fas fa-trash"></i>
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
        <div id="workout-total" className="tracker-total">Total Calories Burned: {totalBurned}</div>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="card-title"><i className="fas fa-chart-pie"></i> Weekly Activity</div>
        </div>
        <div className="chart-container">
          <canvas id="activity-chart"></canvas>
        </div>
      </div>

      <Toast toast={toast} />
    </>
  )
}

export default function Fitness() {
  return <ProtectedLayout><FitnessContent /></ProtectedLayout>
}
