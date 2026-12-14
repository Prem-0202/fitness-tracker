import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import ProtectedLayout from '../components/ProtectedLayout'
import PageHeader from '../components/PageHeader'
import { useToast, Toast } from '../utils/toast'

// Food nutrition database (per 100g)
const foodDatabase = {
  apple: { calories: 52, protein: 0.3, fat: 0.2 },
  banana: { calories: 89, protein: 1.1, fat: 0.3 },
  orange: { calories: 47, protein: 0.9, fat: 0.1 },
  grapes: { calories: 62, protein: 0.6, fat: 0.2 },
  strawberry: { calories: 32, protein: 0.7, fat: 0.3 },
  mango: { calories: 60, protein: 0.8, fat: 0.4 },
  pineapple: { calories: 50, protein: 0.5, fat: 0.1 },
  watermelon: { calories: 30, protein: 0.6, fat: 0.2 },
  avocado: { calories: 160, protein: 2.0, fat: 14.7 },
  broccoli: { calories: 34, protein: 2.8, fat: 0.4 },
  carrot: { calories: 41, protein: 0.9, fat: 0.2 },
  spinach: { calories: 23, protein: 2.9, fat: 0.4 },
  tomato: { calories: 18, protein: 0.9, fat: 0.2 },
  potato: { calories: 77, protein: 2.0, fat: 0.1 },
  rice: { calories: 130, protein: 2.7, fat: 0.3 },
  bread: { calories: 265, protein: 9.0, fat: 3.2 },
  pasta: { calories: 131, protein: 5.0, fat: 1.1 },
  oats: { calories: 389, protein: 16.9, fat: 6.9 },
  chicken: { calories: 165, protein: 31.0, fat: 3.6 },
  beef: { calories: 250, protein: 26.0, fat: 15.0 },
  fish: { calories: 206, protein: 22.0, fat: 12.0 },
  salmon: { calories: 208, protein: 25.4, fat: 12.4 },
  egg: { calories: 155, protein: 13.0, fat: 11.0 },
  milk: { calories: 42, protein: 3.4, fat: 1.0 },
  cheese: { calories: 402, protein: 25.0, fat: 33.0 },
  yogurt: { calories: 59, protein: 10.0, fat: 0.4 },
  almonds: { calories: 579, protein: 21.2, fat: 49.9 },
  chocolate: { calories: 546, protein: 4.9, fat: 31.3 },
}

function calculateNutrition(foodName, quantity) {
  const name = foodName.toLowerCase().trim()
  let data = foodDatabase[name]
  if (!data) {
    for (const key of Object.keys(foodDatabase)) {
      if (name.includes(key) || key.includes(name)) { data = foodDatabase[key]; break }
    }
  }
  if (data) {
    return {
      calories: Math.round((data.calories * quantity) / 100),
      protein: Math.round((data.protein * quantity) / 100 * 10) / 10,
      fat: Math.round((data.fat * quantity) / 100 * 10) / 10
    }
  }
  return { calories: Math.round(quantity * 2), protein: Math.round(quantity * 0.1 * 10) / 10, fat: Math.round(quantity * 0.05 * 10) / 10 }
}

const MEALS = ['breakfast', 'lunch', 'dinner', 'snacks']

function loadMealData() {
  const data = {}
  MEALS.forEach(m => { try { data[m] = JSON.parse(localStorage.getItem(m)) || [] } catch { data[m] = [] } })
  return data
}

function NutritionContent() {
  const { token } = useAuth()
  const { toast, showToast } = useToast()
  const [activeTab, setActiveTab] = useState('breakfast')
  const [mealData, setMealData] = useState(loadMealData)
  const [inputs, setInputs] = useState({ name: '', quantity: '100' })

  const allItems = Object.values(mealData).flat()
  const totalCalories = allItems.reduce((s, i) => s + i.calories, 0)
  const totalProtein = allItems.reduce((s, i) => s + (i.protein || 0), 0)
  const totalFat = allItems.reduce((s, i) => s + (i.fat || 0), 0)

  useEffect(() => {
    MEALS.forEach(m => localStorage.setItem(m, JSON.stringify(mealData[m])))
    localStorage.setItem('totalCalories', totalCalories)
  }, [mealData])

  async function addFood(e) {
    e.preventDefault()
    const quantity = parseInt(inputs.quantity)
    const nutrition = calculateNutrition(inputs.name, quantity)
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    const item = { name: inputs.name, quantity, ...nutrition, time }

    // Try to save to API
    if (token) {
      try {
        await fetch('/api/nutrition', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...item, meal: activeTab, date: new Date().toISOString().split('T')[0] })
        })
      } catch {}
    }

    setMealData(prev => ({ ...prev, [activeTab]: [...prev[activeTab], item] }))
    setInputs({ name: '', quantity: '100' })
    showToast(`Added ${inputs.name} to ${activeTab}`, 'success')
  }

  function deleteItem(meal, index) {
    setMealData(prev => ({ ...prev, [meal]: prev[meal].filter((_, i) => i !== index) }))
  }

  const mealCalories = mealData[activeTab].reduce((s, i) => s + i.calories, 0)

  return (
    <>
      <PageHeader title="Nutrition Tracker" />

      <div className="card">
        <div className="card-header">
          <div className="card-title"><i className="fas fa-apple-alt"></i> Nutrition Tracker</div>
        </div>

        <div className="tabs">
          {MEALS.map(m => (
            <button key={m} className={`tab ${activeTab === m ? 'active' : ''}`} onClick={() => setActiveTab(m)}>
              {m.charAt(0).toUpperCase() + m.slice(1)}
            </button>
          ))}
        </div>

        <form onSubmit={addFood}>
          <div className="form-row">
            <div className="form-group">
              <input
                type="text"
                placeholder="Food item (e.g., apple, rice, chicken)"
                value={inputs.name}
                onChange={e => setInputs(p => ({ ...p, name: e.target.value }))}
                required
              />
            </div>
            <div className="form-group" style={{ flex: '0 0 160px' }}>
              <input
                type="number"
                placeholder="Quantity (g)"
                value={inputs.quantity}
                onChange={e => setInputs(p => ({ ...p, quantity: e.target.value }))}
                min="1" required
              />
            </div>
            <button type="submit" className="btn">Add Food</button>
          </div>
        </form>

        <ul className="tracker-list">
          {mealData[activeTab].map((item, i) => (
            <li key={i}>
              <div>
                <div style={{ fontWeight: 600 }}>{item.name}</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--gray)' }}>{item.quantity}g • {item.time}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--gray)' }}>P: {item.protein}g • F: {item.fat}g</div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <span style={{ fontWeight: 600 }}>{item.calories} cal</span>
                <button className="list-btn delete" onClick={() => deleteItem(activeTab, i)}>
                  <i className="fas fa-trash"></i>
                </button>
              </div>
            </li>
          ))}
        </ul>
        <div className="tracker-total">
          {activeTab.charAt(0).toUpperCase() + activeTab.slice(1)}: {mealCalories} cal
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="card-title"><i className="fas fa-bullseye"></i> Daily Nutrition Goals</div>
        </div>
        <div className="form-group">
          <label>Calories</label>
          <div className="progress-container">
            <div className="progress-bar" style={{ width: `${Math.min((totalCalories / 2000) * 100, 100)}%` }}></div>
          </div>
          <div style={{ textAlign: 'center', fontSize: '0.9rem', marginTop: '0.25rem' }}>{totalCalories} / 2000</div>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label>Protein</label>
            <div className="progress-container">
              <div className="progress-bar" style={{ width: `${Math.min((totalProtein / 150) * 100, 100)}%`, background: 'var(--gradient-success)' }}></div>
            </div>
            <div style={{ textAlign: 'center', fontSize: '0.9rem' }}>{Math.round(totalProtein * 10) / 10}g / 150g</div>
          </div>
          <div className="form-group">
            <label>Fat</label>
            <div className="progress-container">
              <div className="progress-bar" style={{ width: `${Math.min((totalFat / 65) * 100, 100)}%`, background: 'var(--gradient-warning)' }}></div>
            </div>
            <div style={{ textAlign: 'center', fontSize: '0.9rem' }}>{Math.round(totalFat * 10) / 10}g / 65g</div>
          </div>
        </div>
      </div>

      <Toast toast={toast} />
    </>
  )
}

export default function Nutrition() {
  return <ProtectedLayout><NutritionContent /></ProtectedLayout>
}
