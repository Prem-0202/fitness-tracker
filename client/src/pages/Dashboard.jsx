import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import ProtectedLayout from '../components/ProtectedLayout'
import PageHeader from '../components/PageHeader'

function DashboardContent() {
  const { user, token } = useAuth()
  const chartRef = useRef(null)
  const chartInstance = useRef(null)

  const totalCalories = parseInt(localStorage.getItem('totalCalories')) || 0
  const totalBurned = parseInt(localStorage.getItem('totalBurned')) || 0
  const waterCount = parseInt(localStorage.getItem('waterCount')) || 0
  const healthScore = 82

  useEffect(() => {
    const ctx = document.getElementById('health-chart')
    if (!ctx || !window.Chart) return
    if (chartInstance.current) chartInstance.current.destroy()

    chartInstance.current = new window.Chart(ctx, {
      type: 'line',
      data: {
        labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        datasets: [
          {
            label: 'Calories Consumed',
            data: [1800, 1950, 2100, 1900, 2200, 1700, 2000],
            borderColor: '#6366f1',
            backgroundColor: 'rgba(99, 102, 241, 0.1)',
            tension: 0.3,
            fill: true
          },
          {
            label: 'Calories Burned',
            data: [350, 420, 380, 450, 500, 300, 400],
            borderColor: '#ef4444',
            backgroundColor: 'rgba(239, 68, 68, 0.1)',
            tension: 0.3,
            fill: true
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { labels: { color: '#f8fafc' } } },
        scales: {
          y: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(255,255,255,0.1)' } },
          x: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(255,255,255,0.1)' } }
        }
      }
    })

    return () => { if (chartInstance.current) chartInstance.current.destroy() }
  }, [])

  return (
    <>
      <PageHeader title="Corporate Wellness Dashboard" />

      <div className="dashboard-grid">
        <div className="stat-card purple">
          <div className="stat-header">
            <div className="stat-title">HEALTH SCORE</div>
            <div className="stat-icon purple"><i className="fas fa-heart"></i></div>
          </div>
          <div className="stat-value" id="health-score">{healthScore}</div>
          <div className="stat-change up"><i className="fas fa-arrow-up"></i> 5% from last month</div>
        </div>

        <div className="stat-card cyan">
          <div className="stat-header">
            <div className="stat-title">CALORIES CONSUMED</div>
            <div className="stat-icon cyan"><i className="fas fa-utensils"></i></div>
          </div>
          <div className="stat-value" id="dashboard-calories">{totalCalories}</div>
          <div className="stat-change">Target: 2,000</div>
        </div>

        <div className="stat-card green">
          <div className="stat-header">
            <div className="stat-title">CALORIES BURNED</div>
            <div className="stat-icon green"><i className="fas fa-fire"></i></div>
          </div>
          <div className="stat-value" id="dashboard-burned">{totalBurned}</div>
          <div className="stat-change">Goal: 400</div>
        </div>

        <div className="stat-card orange">
          <div className="stat-header">
            <div className="stat-title">WATER INTAKE</div>
            <div className="stat-icon orange"><i className="fas fa-tint"></i></div>
          </div>
          <div className="stat-value" id="dashboard-water">{waterCount}/8</div>
          <div className="stat-change">{Math.round((waterCount / 8) * 100)}% of daily goal</div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="card-title"><i className="fas fa-chart-line"></i> Weekly Health Overview</div>
          <div className="card-actions">
            <button className="btn btn-outline"><i className="fas fa-download"></i> Export</button>
            <button className="btn"><i className="fas fa-share"></i> Share Report</button>
          </div>
        </div>
        <div className="chart-container">
          <canvas id="health-chart"></canvas>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="card-title"><i className="fas fa-bolt"></i> Quick Actions</div>
        </div>
        <div className="form-row" style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
          <Link to="/profile" className="btn"><i className="fas fa-calculator"></i> Update BMI</Link>
          <Link to="/nutrition" className="btn"><i className="fas fa-utensils"></i> Log Meal</Link>
          <Link to="/fitness" className="btn"><i className="fas fa-running"></i> Log Workout</Link>
          <Link to="/hydration" className="btn"><i className="fas fa-tint"></i> Log Water</Link>
        </div>
      </div>
    </>
  )
}

export default function Dashboard() {
  return (
    <ProtectedLayout>
      <DashboardContent />
    </ProtectedLayout>
  )
}
