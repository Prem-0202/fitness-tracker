import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { X, Dumbbell, Utensils, Droplets, Loader2, Check } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { SegmentedControl } from './MotionPrimitives'
import { getLocalDateKey } from '../utils/date'

const MODES = [
  { value: 'workout', label: 'Workout', icon: Dumbbell },
  { value: 'meal', label: 'Meal', icon: Utensils },
  { value: 'water', label: 'Water', icon: Droplets }
]

export default function QuickLogModal({ open, onClose, onSuccess }) {
  const { token } = useAuth()
  const [mode, setMode] = useState('workout')
  const [saving, setSaving] = useState(false)
  const [status, setStatus] = useState('')

  const [workout, setWorkout] = useState({ name: '', type: 'cardio', duration: '30' })
  const [meal, setMeal] = useState({ mealType: 'snacks', name: '', calories: '250', protein: '15' })
  const [glasses, setGlasses] = useState('2')

  async function handleSubmit(e) {
    e.preventDefault()
    if (!token) return
    setSaving(true)
    setStatus('')

    try {
      let res
      if (mode === 'workout') {
        res = await fetch('/api/workouts', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: workout.name,
            type: workout.type,
            duration: parseInt(workout.duration, 10) || 30,
            intensity: 'moderate'
          })
        })
      } else if (mode === 'meal') {
        res = await fetch('/api/nutrition', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mealType: meal.mealType,
            name: meal.name,
            calories: Number(meal.calories) || 0,
            protein: Number(meal.protein) || 0,
            quantity: 1,
            unit: 'serving',
            date: getLocalDateKey()
          })
        })
      } else {
        const g = Math.max(0, Math.min(30, parseInt(glasses, 10) || 1))
        res = await fetch('/api/hydration/addhydra', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ glasses: g, amount: g * 250, date: getLocalDateKey() })
        })
      }

      const json = await res.json()
      if (json.success) {
        setStatus('Logged!')
        window.dispatchEvent(new CustomEvent('trackbuddy:data-updated'))
        if (onSuccess) onSuccess()
        setTimeout(() => {
          setStatus('')
          onClose()
        }, 450)
      } else {
        setStatus(json.message || 'Could not save')
      }
    } catch {
      setStatus('Network error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="modal-panel"
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            onClick={e => e.stopPropagation()}
          >
            <div className="card-header" style={{ marginBottom: '1rem' }}>
              <div className="card-title">Quick Log Telemetry</div>
              <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
                <X size={16} />
              </button>
            </div>

            <div style={{ marginBottom: '1.15rem' }}>
              <SegmentedControl options={MODES} value={mode} onChange={setMode} layoutId="quick-log-tab" />
            </div>

            <form onSubmit={handleSubmit}>
              {mode === 'workout' && (
                <>
                  <div className="form-group">
                    <label>Session Title</label>
                    <input
                      type="text"
                      placeholder="e.g., Evening Run"
                      value={workout.name}
                      onChange={e => setWorkout(p => ({ ...p, name: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label>Type</label>
                      <select value={workout.type} onChange={e => setWorkout(p => ({ ...p, type: e.target.value }))}>
                        <option value="cardio">Cardio</option>
                        <option value="strength">Strength</option>
                        <option value="hiit">HIIT</option>
                        <option value="flexibility">Flexibility</option>
                        <option value="sports">Sports</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label>Minutes</label>
                      <input
                        type="number"
                        min="1"
                        max="300"
                        value={workout.duration}
                        onChange={e => setWorkout(p => ({ ...p, duration: e.target.value }))}
                        required
                      />
                    </div>
                  </div>
                </>
              )}

              {mode === 'meal' && (
                <>
                  <div className="form-row">
                    <div className="form-group">
                      <label>Meal</label>
                      <select value={meal.mealType} onChange={e => setMeal(p => ({ ...p, mealType: e.target.value }))}>
                        <option value="breakfast">Breakfast</option>
                        <option value="lunch">Lunch</option>
                        <option value="dinner">Dinner</option>
                        <option value="snacks">Snacks</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label>Food Name</label>
                      <input
                        type="text"
                        placeholder="Protein Shake"
                        value={meal.name}
                        onChange={e => setMeal(p => ({ ...p, name: e.target.value }))}
                        required
                      />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label>Calories</label>
                      <input
                        type="number"
                        min="0"
                        value={meal.calories}
                        onChange={e => setMeal(p => ({ ...p, calories: e.target.value }))}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>Protein (g)</label>
                      <input
                        type="number"
                        min="0"
                        step="0.1"
                        value={meal.protein}
                        onChange={e => setMeal(p => ({ ...p, protein: e.target.value }))}
                      />
                    </div>
                  </div>
                </>
              )}

              {mode === 'water' && (
                <div className="form-group">
                  <label>Set Today&apos;s Total Glasses (250ml each)</label>
                  <input
                    type="number"
                    min="0"
                    max="30"
                    value={glasses}
                    onChange={e => setGlasses(e.target.value)}
                    required
                  />
                </div>
              )}

              {status && (
                <div className="mono" style={{ fontSize: '0.8rem', color: 'var(--emerald)', marginBottom: '0.75rem' }}>
                  {status}
                </div>
              )}

              <button type="submit" className="btn" style={{ width: '100%' }} disabled={saving}>
                {saving ? <><Loader2 size={16} className="spin-icon" /> Saving...</> : <><Check size={16} /> Save Entry</>}
              </button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
