import { useState, useEffect, useRef } from 'react'
import { useAuth } from '../context/AuthContext'
import ProtectedLayout from '../components/ProtectedLayout'
import PageHeader from '../components/PageHeader'

const WATER_GOAL = 8

function HydrationContent() {
  const { token } = useAuth()
  const chartRef = useRef(null)
  const [waterCount, setWaterCount] = useState(() => parseInt(localStorage.getItem('waterCount')) || 0)

  useEffect(() => {
    fetchHydrationData()
  }, [])

  useEffect(() => {
    localStorage.setItem('waterCount', waterCount)
  }, [waterCount])

  useEffect(() => {
    const ctx = document.getElementById('hydration-chart')
    if (!ctx || !window.Chart) return
    if (chartRef.current) chartRef.current.destroy()

    chartRef.current = new window.Chart(ctx, {
      type: 'line',
      data: {
        labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        datasets: [{
          label: 'Water Intake (glasses)',
          data: [6, 8, 7, 8, 6, 7, 8],
          borderColor: '#06b6d4',
          backgroundColor: 'rgba(6,182,212,0.1)',
          tension: 0.4,
          fill: true
        }]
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

  async function fetchHydrationData() {
    try {
      const today = new Date().toISOString().split('T')[0]
      const res = await fetch(`/api/hydration/gethydra?date=${today}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.ok) {
        const result = await res.json()
        if (result.success && result.data?.length > 0) {
          setWaterCount(result.data[0].glasses || 0)
        }
      }
    } catch {}
  }

  async function saveHydration(glasses) {
    try {
      await fetch('/api/hydration/addhydra', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ glasses, amount: glasses * 250 })
      })
    } catch {}
  }

  async function addGlass() {
    if (waterCount < WATER_GOAL) {
      const next = waterCount + 1
      setWaterCount(next)
      await saveHydration(next)
    }
  }

  async function resetWater() {
    setWaterCount(0)
    await saveHydration(0)
  }

  async function clickGlass(num) {
    setWaterCount(num)
    await saveHydration(num)
  }

  const progress = (waterCount / WATER_GOAL) * 100

  return (
    <>
      <PageHeader title="Hydration Tracker" />

      <div className="card">
        <div className="card-header">
          <div className="card-title"><i className="fas fa-tint"></i> Hydration Tracker</div>
        </div>
        <div className="water-tracker">
          <h3 style={{ marginBottom: '1rem' }}>Daily Water Intake Goal: 8 glasses (2 liters)</h3>
          <div className="water-glasses">
            {Array.from({ length: WATER_GOAL }, (_, i) => (
              <div
                key={i + 1}
                className={`water-glass ${i < waterCount ? 'filled' : ''}`}
                data-glass={i + 1}
                onClick={() => clickGlass(i + 1)}
              ></div>
            ))}
          </div>
          <div className="progress-container">
            <div id="water-progress" className="progress-bar" style={{ width: `${progress}%`, background: 'var(--gradient-accent)' }}></div>
          </div>
          <div id="water-count" style={{ margin: '1rem 0', fontWeight: 600 }}>
            Glasses: {waterCount}/{WATER_GOAL}
          </div>
          <div className="form-row" style={{ justifyContent: 'center' }}>
            <button id="add-glass" className="btn" onClick={addGlass}>
              <i className="fas fa-plus"></i> Add 1 Glass
            </button>
            <button id="reset-water" className="btn btn-outline" onClick={resetWater}>
              <i className="fas fa-redo"></i> Reset
            </button>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="card-title"><i className="fas fa-chart-line"></i> Weekly Hydration</div>
        </div>
        <div className="chart-container">
          <canvas id="hydration-chart"></canvas>
        </div>
      </div>
    </>
  )
}

export default function Hydration() {
  return <ProtectedLayout><HydrationContent /></ProtectedLayout>
}
