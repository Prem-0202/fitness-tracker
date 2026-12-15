import { useState, useEffect, useCallback } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Utensils,
  Coffee,
  Sun,
  Moon,
  Cookie,
  Plus,
  Trash2,
  Target,
  SlidersHorizontal,
  Loader2
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import ProtectedLayout from '../components/ProtectedLayout'
import PageHeader from '../components/PageHeader'
import { TideParallax, TideReveal, TideStagger, TideStaggerItem } from '../components/TideScroll'
import { SpotlightCard, AnimatedRing, SegmentedControl, AnimatedNumber } from '../components/MotionPrimitives'
import { useToast, Toast } from '../utils/toast'
import { getLocalDateKey } from '../utils/date'

// Nutrition database per 100g
const FOOD_DB = {
  apple: { calories: 52, protein: 0.3, carbs: 14, fat: 0.2 },
  banana: { calories: 89, protein: 1.1, carbs: 23, fat: 0.3 },
  orange: { calories: 47, protein: 0.9, carbs: 12, fat: 0.1 },
  grapes: { calories: 62, protein: 0.6, carbs: 16, fat: 0.2 },
  strawberry: { calories: 32, protein: 0.7, carbs: 7.7, fat: 0.3 },
  mango: { calories: 60, protein: 0.8, carbs: 15, fat: 0.4 },
  avocado: { calories: 160, protein: 2.0, carbs: 8.5, fat: 14.7 },
  broccoli: { calories: 34, protein: 2.8, carbs: 7.0, fat: 0.4 },
  spinach: { calories: 23, protein: 2.9, carbs: 3.6, fat: 0.4 },
  potato: { calories: 77, protein: 2.0, carbs: 17, fat: 0.1 },
  'sweet potato': { calories: 86, protein: 1.6, carbs: 20, fat: 0.1 },
  rice: { calories: 130, protein: 2.7, carbs: 28, fat: 0.3 },
  quinoa: { calories: 120, protein: 4.4, carbs: 21, fat: 1.9 },
  bread: { calories: 265, protein: 9.0, carbs: 49, fat: 3.2 },
  pasta: { calories: 131, protein: 5.0, carbs: 25, fat: 1.1 },
  oats: { calories: 389, protein: 16.9, carbs: 66, fat: 6.9 },
  chicken: { calories: 165, protein: 31.0, carbs: 0, fat: 3.6 },
  turkey: { calories: 135, protein: 29.0, carbs: 0, fat: 1.7 },
  beef: { calories: 250, protein: 26.0, carbs: 0, fat: 15.0 },
  fish: { calories: 206, protein: 22.0, carbs: 0, fat: 12.0 },
  salmon: { calories: 208, protein: 25.4, carbs: 0, fat: 12.4 },
  tuna: { calories: 132, protein: 29.0, carbs: 0, fat: 1.0 },
  tofu: { calories: 76, protein: 8.0, carbs: 1.9, fat: 4.8 },
  paneer: { calories: 265, protein: 18.3, carbs: 1.2, fat: 20.8 },
  egg: { calories: 155, protein: 13.0, carbs: 1.1, fat: 11.0 },
  milk: { calories: 42, protein: 3.4, carbs: 5.0, fat: 1.0 },
  cheese: { calories: 402, protein: 25.0, carbs: 1.3, fat: 33.0 },
  yogurt: { calories: 59, protein: 10.0, carbs: 3.6, fat: 0.4 },
  almonds: { calories: 579, protein: 21.2, carbs: 21.6, fat: 49.9 },
  peanut: { calories: 567, protein: 25.8, carbs: 16.1, fat: 49.2 },
  whey: { calories: 380, protein: 78.0, carbs: 8.0, fat: 4.0 },
  chocolate: { calories: 546, protein: 4.9, carbs: 61, fat: 31.3 }
}

const QUICK_PICKS = ['Chicken', 'Rice', 'Oats', 'Egg', 'Salmon', 'Banana', 'Yogurt', 'Almonds']

function estimateNutrition(foodName, quantity) {
  const name = foodName.toLowerCase().trim()
  let match = FOOD_DB[name]
  if (!match && name.length >= 2) {
    for (const key of Object.keys(FOOD_DB)) {
      if (name.includes(key) || key.includes(name)) {
        match = FOOD_DB[key]
        break
      }
    }
  }
  const qty = Math.max(1, Number(quantity) || 100)
  if (match) {
    return {
      matched: true,
      calories: Math.round((match.calories * qty) / 100),
      protein: Math.round(((match.protein * qty) / 100) * 10) / 10,
      carbs: Math.round(((match.carbs * qty) / 100) * 10) / 10,
      fat: Math.round(((match.fat * qty) / 100) * 10) / 10
    }
  }
  return {
    matched: false,
    calories: Math.round(qty * 1.8),
    protein: Math.round(qty * 0.08 * 10) / 10,
    carbs: Math.round(qty * 0.22 * 10) / 10,
    fat: Math.round(qty * 0.05 * 10) / 10
  }
}

function NutritionContent({ onOpenMenu }) {
  const { token, user } = useAuth()
  const { toast, showToast } = useToast()

  const [activeTab, setActiveTab] = useState('breakfast')
  const [daily, setDaily] = useState({
    meals: { breakfast: [], lunch: [], dinner: [], snacks: [] },
    totals: { calories: 0, protein: 0, carbs: 0, fat: 0 },
    goals: {
      calories: user?.dailyCalorieTarget ?? 2000,
      protein: user?.dailyProteinTarget ?? 150,
      carbs: user?.dailyCarbsTarget ?? 250,
      fat: user?.dailyFatTarget ?? 65
    }
  })
  const [customMode, setCustomMode] = useState(false)
  const [saving, setSaving] = useState(false)
  const [inputs, setInputs] = useState({
    name: '',
    quantity: '100',
    calories: '',
    protein: '',
    carbs: '',
    fat: ''
  })

  const fetchDailyNutrition = useCallback(async () => {
    if (!token) return
    try {
      const today = getLocalDateKey()
      const res = await fetch(`/api/nutrition/daily?date=${today}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      const json = await res.json()
      if (json.success && json.data) {
        setDaily(json.data)
      }
    } catch {
      showToast('Failed to load nutrition logs', 'error')
    }
  }, [token, showToast])

  useEffect(() => {
    fetchDailyNutrition()
  }, [fetchDailyNutrition])

  const preview = estimateNutrition(inputs.name, inputs.quantity)

  async function addFood(e) {
    e.preventDefault()
    if (!inputs.name.trim()) return

    setSaving(true)
    const quantity = Math.max(1, parseFloat(inputs.quantity) || 100)
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

    const payload = {
      mealType: activeTab,
      name: inputs.name.trim(),
      quantity,
      unit: 'g',
      date: getLocalDateKey(),
      time,
      calories: customMode && inputs.calories !== '' ? Number(inputs.calories) : preview.calories,
      protein: customMode && inputs.protein !== '' ? Number(inputs.protein) : preview.protein,
      carbs: customMode && inputs.carbs !== '' ? Number(inputs.carbs) : preview.carbs,
      fat: customMode && inputs.fat !== '' ? Number(inputs.fat) : preview.fat
    }

    try {
      const res = await fetch('/api/nutrition', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
      const json = await res.json()
      if (json.success) {
        showToast(`Logged ${payload.name} (${payload.calories} cal) to ${activeTab}`, 'success')
        setInputs({ name: '', quantity: '100', calories: '', protein: '', carbs: '', fat: '' })
        await fetchDailyNutrition()
      } else {
        showToast(json.message || 'Failed to save food item', 'error')
      }
    } catch {
      showToast('Server error saving food', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function deleteItem(entryId, itemIndex) {
    try {
      const res = await fetch(`/api/nutrition/${entryId}/items/${itemIndex}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      })
      const json = await res.json()
      if (json.success) {
        showToast('Food item removed', 'info')
        await fetchDailyNutrition()
      } else {
        showToast(json.message || 'Could not delete item', 'error')
      }
    } catch {
      showToast('Failed to remove item', 'error')
    }
  }

  const mealDocs = daily.meals[activeTab] || []
  const flattenedMealItems = mealDocs.flatMap(doc =>
    (doc.foodItems || []).map((item, idx) => ({ ...item, entryId: doc.id, itemIndex: idx }))
  )
  const mealCalories = Math.round(mealDocs.reduce((s, d) => s + (d.totalCalories || 0), 0))

  const mealCalSummary = (key) =>
    Math.round((daily.meals[key] || []).reduce((s, d) => s + (d.totalCalories || 0), 0))

  const mealTabs = [
    { value: 'breakfast', label: 'Breakfast', icon: Coffee, badge: `${mealCalSummary('breakfast')}` },
    { value: 'lunch', label: 'Lunch', icon: Sun, badge: `${mealCalSummary('lunch')}` },
    { value: 'dinner', label: 'Dinner', icon: Moon, badge: `${mealCalSummary('dinner')}` },
    { value: 'snacks', label: 'Snacks', icon: Cookie, badge: `${mealCalSummary('snacks')}` }
  ]

  const { totals, goals } = daily

  return (
    <>
      <PageHeader
        title="Nutrition Intelligence"
        subtitle="Real-time macro logging synced to MongoDB via Prisma"
        onMenuClick={onOpenMenu}
      />

      {/* Macro Summary Parallax Banner */}
      <TideParallax offset={12} className="section-gap">
        <SpotlightCard accent="indigo" hoverLift={false}>
          <div className="card-header">
            <div className="card-title">
              <span className="card-title-icon"><Target size={16} /></span>
              Daily Calorie &amp; Macro Targets
            </div>
            <span className="badge badge-cyan mono">
              Remaining: {Math.max(0, Math.round(goals.calories - totals.calories))} kcal
            </span>
          </div>

          <div className="bento-asymmetric" style={{ marginBottom: 0, alignItems: 'center' }}>
            <div style={{ display: 'grid', gap: '1rem' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                  <span style={{ fontWeight: 600 }}>Protein</span>
                  <span className="mono">{totals.protein}g / {goals.protein}g</span>
                </div>
                <div className="progress-container">
                  <motion.div
                    className="progress-bar"
                    style={{ background: 'var(--gradient-success)' }}
                    animate={{ width: `${Math.min(100, (totals.protein / Math.max(1, goals.protein)) * 100)}%` }}
                    transition={{ duration: 0.7 }}
                  />
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                  <span style={{ fontWeight: 600 }}>Carbohydrates</span>
                  <span className="mono">{totals.carbs}g / {goals.carbs}g</span>
                </div>
                <div className="progress-container">
                  <motion.div
                    className="progress-bar"
                    style={{ background: 'var(--gradient-accent)' }}
                    animate={{ width: `${Math.min(100, (totals.carbs / Math.max(1, goals.carbs)) * 100)}%` }}
                    transition={{ duration: 0.7 }}
                  />
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                  <span style={{ fontWeight: 600 }}>Fats</span>
                  <span className="mono">{totals.fat}g / {goals.fat}g</span>
                </div>
                <div className="progress-container">
                  <motion.div
                    className="progress-bar"
                    style={{ background: 'var(--gradient-warning)' }}
                    animate={{ width: `${Math.min(100, (totals.fat / Math.max(1, goals.fat)) * 100)}%` }}
                    transition={{ duration: 0.7 }}
                  />
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', gap: '1.5rem', alignItems: 'center' }}>
              <AnimatedRing
                value={totals.calories}
                max={goals.calories}
                size={150}
                strokeWidth={12}
                color="#6366f1"
                secondaryColor="#10b981"
                label="kcal today"
                sublabel={`Goal ${goals.calories}`}
                idSuffix="nutrition-cal"
              />
            </div>
          </div>
        </SpotlightCard>
      </TideParallax>

      {/* Meal Logger */}
      <TideReveal className="section-gap">
        <SpotlightCard hoverLift={false}>
          <div className="card-header">
            <div className="card-title">
              <span className="card-title-icon"><Utensils size={16} /></span>
              Log Food by Meal
            </div>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setCustomMode(v => !v)}
            >
              <SlidersHorizontal size={14} /> {customMode ? 'Auto Estimate' : 'Custom Macros'}
            </button>
          </div>

          <div style={{ marginBottom: '1.25rem' }}>
            <SegmentedControl
              options={mealTabs}
              value={activeTab}
              onChange={setActiveTab}
              layoutId="nutrition-meal-tab"
            />
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', marginBottom: '1rem' }}>
            {QUICK_PICKS.map(food => (
              <button
                key={food}
                type="button"
                className="btn btn-outline btn-sm"
                style={{ padding: '0.3rem 0.7rem', fontSize: '0.76rem' }}
                onClick={() => setInputs(p => ({ ...p, name: food }))}
              >
                + {food}
              </button>
            ))}
          </div>

          <form onSubmit={addFood}>
            <div className="form-row">
              <div className="form-group">
                <label>Food Item</label>
                <input
                  type="text"
                  placeholder="e.g., Chicken, Oats, Salmon, Rice..."
                  value={inputs.name}
                  onChange={e => setInputs(p => ({ ...p, name: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group" style={{ flex: '0 0 170px' }}>
                <label>Quantity (grams)</label>
                <input
                  type="number"
                  placeholder="100"
                  value={inputs.quantity}
                  onChange={e => setInputs(p => ({ ...p, quantity: e.target.value }))}
                  min="1"
                  required
                />
              </div>
            </div>

            {customMode && (
              <div className="form-row">
                <div className="form-group">
                  <label>Calories</label>
                  <input
                    type="number"
                    placeholder={String(preview.calories)}
                    value={inputs.calories}
                    onChange={e => setInputs(p => ({ ...p, calories: e.target.value }))}
                    min="0"
                  />
                </div>
                <div className="form-group">
                  <label>Protein (g)</label>
                  <input
                    type="number"
                    step="0.1"
                    placeholder={String(preview.protein)}
                    value={inputs.protein}
                    onChange={e => setInputs(p => ({ ...p, protein: e.target.value }))}
                    min="0"
                  />
                </div>
                <div className="form-group">
                  <label>Carbs (g)</label>
                  <input
                    type="number"
                    step="0.1"
                    placeholder={String(preview.carbs)}
                    value={inputs.carbs}
                    onChange={e => setInputs(p => ({ ...p, carbs: e.target.value }))}
                    min="0"
                  />
                </div>
                <div className="form-group">
                  <label>Fat (g)</label>
                  <input
                    type="number"
                    step="0.1"
                    placeholder={String(preview.fat)}
                    value={inputs.fat}
                    onChange={e => setInputs(p => ({ ...p, fat: e.target.value }))}
                    min="0"
                  />
                </div>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
              {inputs.name.trim() ? (
                <div className="badge badge-primary mono">
                  {preview.matched ? 'Database match:' : 'Estimated:'} {preview.calories} kcal • P:{preview.protein}g • C:{preview.carbs}g • F:{preview.fat}g
                </div>
              ) : (
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Type a food name for instant macro estimation
                </span>
              )}

              <button type="submit" className="btn" disabled={saving}>
                {saving ? <><Loader2 size={16} /> Saving...</> : <><Plus size={16} /> Add to {activeTab}</>}
              </button>
            </div>
          </form>

          <ul className="tracker-list">
            <AnimatePresence>
              {flattenedMealItems.length === 0 ? (
                <li style={{ justifyContent: 'center', color: 'var(--text-secondary)' }}>
                  No items logged for {activeTab} today yet.
                </li>
              ) : (
                flattenedMealItems.map((item) => (
                  <motion.li
                    key={`${item.entryId}-${item.itemIndex}-${item.name}`}
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                  >
                    <div>
                      <div style={{ fontWeight: 700 }}>{item.name}</div>
                      <div style={{ fontSize: '0.79rem', color: 'var(--text-secondary)' }}>
                        {item.quantity}{item.unit || 'g'} • {item.time || 'Today'}
                      </div>
                      <div className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                        P: {item.protein || 0}g • C: {item.carbs || 0}g • F: {item.fat || 0}g
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
                      <span className="mono" style={{ fontWeight: 700, color: 'var(--primary-light)' }}>
                        {Math.round(item.calories)} cal
                      </span>
                      <button
                        type="button"
                        className="list-btn delete"
                        onClick={() => deleteItem(item.entryId, item.itemIndex)}
                        title="Delete food item"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </motion.li>
                ))
              )}
            </AnimatePresence>
          </ul>

          <div className="tracker-total mono">
            {activeTab.charAt(0).toUpperCase() + activeTab.slice(1)} Subtotal:{' '}
            <AnimatedNumber value={mealCalories} suffix=" kcal" />
          </div>
        </SpotlightCard>
      </TideReveal>

      <TideStagger className="dashboard-grid" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
        {mealTabs.map(m => (
          <TideStaggerItem key={m.value}>
            <SpotlightCard
              accent="indigo"
              onClick={() => setActiveTab(m.value)}
              style={{ cursor: 'pointer' }}
            >
              <div className="stat-title">{m.label}</div>
              <div className="stat-value" style={{ fontSize: '1.55rem', marginTop: '0.4rem' }}>
                <AnimatedNumber value={Number(m.badge)} suffix=" cal" />
              </div>
              <div className="stat-change">{(daily.meals[m.value] || []).reduce((s, d) => s + (d.foodItems?.length || 0), 0)} items</div>
            </SpotlightCard>
          </TideStaggerItem>
        ))}
      </TideStagger>

      <Toast toast={toast} />
    </>
  )
}

export default function Nutrition() {
  return (
    <ProtectedLayout>
      <NutritionContent />
    </ProtectedLayout>
  )
}
