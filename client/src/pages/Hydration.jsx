import { useState, useEffect, useCallback } from 'react'
import { Bar } from 'react-chartjs-2'
import { motion } from 'framer-motion'
import { Droplets, Plus, Minus, RotateCcw, BarChart3 } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import ProtectedLayout from '../components/ProtectedLayout'
import PageHeader from '../components/PageHeader'
import '../components/ChartConfig'
import { getChartOptions } from '../components/ChartConfig'
import { TideParallax, TideReveal, TideWaveMeter } from '../components/TideScroll'
import { SpotlightCard, AnimatedNumber } from '../components/MotionPrimitives'
import { useToast, Toast } from '../utils/toast'
import { getLocalDateKey } from '../utils/date'

function HydrationContent({ onOpenMenu }) {
  const { token, user } = useAuth()
  const { isDark } = useTheme()
  const { toast, showToast } = useToast()

  const waterGoal = user?.dailyWaterTarget ?? 8
  const [waterCount, setWaterCount] = useState(0)
  const [weeklySeries, setWeeklySeries] = useState([])
  const [saving, setSaving] = useState(false)

  const fetchHydrationData = useCallback(async () => {
    if (!token) return
    try {
      const today = getLocalDateKey()
      const res = await fetch(`/api/hydration/gethydra?date=${today}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      const json = await res.json()
      if (json.success) {
        if (json.data?.length > 0) {
          setWaterCount(json.data[0].glasses ?? 0)
        } else {
          setWaterCount(0)
        }
        setWeeklySeries(json.weeklySeries || [])
      }
    } catch {
      showToast('Failed to load hydration logs', 'error')
    }
  }, [token, showToast])

  useEffect(() => {
    fetchHydrationData()
  }, [fetchHydrationData])

  async function updateHydration(nextGlasses) {
    const clamped = Math.max(0, Math.min(30, nextGlasses))
    setWaterCount(clamped)
    setSaving(true)

    try {
      const res = await fetch('/api/hydration/addhydra', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ glasses: clamped, amount: clamped * 250, date: getLocalDateKey() })
      })
      const json = await res.json()
      if (json.success) {
        await fetchHydrationData()
      } else {
        showToast(json.message || 'Could not update hydration', 'error')
      }
    } catch {
      showToast('Network error updating hydration', 'error')
    } finally {
      setSaving(false)
    }
  }

  const pct = Math.min(100, (waterCount / Math.max(1, waterGoal)) * 100)

  const chartData = {
    labels: weeklySeries.map(d => d.label),
    datasets: [
      {
        label: 'Glasses (250ml)',
        data: weeklySeries.map(d => d.glasses),
        backgroundColor: weeklySeries.map(d =>
          d.glasses >= waterGoal ? 'rgba(6, 182, 212, 0.85)' : 'rgba(99, 102, 241, 0.65)'
        ),
        borderRadius: 10,
        borderSkipped: false
      }
    ]
  }

  return (
    <>
      <PageHeader
        title="Tide Hydration"
        subtitle="Dynamic fluid telemetry synced to MongoDB via Prisma"
        onMenuClick={onOpenMenu}
      />

      <TideParallax offset={12} className="section-gap">
        <SpotlightCard accent="cyan" hoverLift={false}>
          <div className="card-header">
            <div className="card-title">
              <span className="card-title-icon"><Droplets size={16} /></span>
              Daily Water Goal: {waterGoal} Glasses ({(waterGoal * 0.25).toFixed(1)}L)
            </div>
            <span className="badge badge-cyan mono">{waterCount * 250} ml logged today</span>
          </div>

          <div className="bento-two" style={{ alignItems: 'center', marginBottom: 0 }}>
            <div style={{ textAlign: 'center', padding: '0.5rem 0' }}>
              <TideWaveMeter
                percentage={pct}
                label={`${waterCount}/${waterGoal} glasses`}
                sublabel={`${waterCount * 250} ml`}
              />
            </div>

            <div>
              <div style={{ textAlign: 'center', marginBottom: '0.6rem', color: 'var(--text-secondary)', fontSize: '0.86rem' }}>
                Click any glass to set today&apos;s intake directly
              </div>
              <div className="water-glasses">
                {Array.from({ length: Math.max(waterGoal, waterCount) }, (_, i) => (
                  <motion.button
                    key={i + 1}
                    type="button"
                    className={`water-glass ${i < waterCount ? 'filled' : ''}`}
                    onClick={() => updateHydration(i + 1)}
                    whileHover={{ y: -5, scale: 1.05 }}
                    whileTap={{ scale: 0.94 }}
                    aria-label={`Set ${i + 1} glasses`}
                    title={`${i + 1} glass${i === 0 ? '' : 'es'} (${(i + 1) * 250}ml)`}
                  />
                ))}
              </div>

              <div style={{ textAlign: 'center', margin: '0.75rem 0', fontSize: '1.05rem', fontWeight: 700 }}>
                <AnimatedNumber value={waterCount} /> / {waterGoal} glasses (
                <AnimatedNumber value={waterCount * 250} suffix=" ml" />)
              </div>

              <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '0.65rem' }}>
                <button
                  type="button"
                  className="btn btn-cyan"
                  onClick={() => updateHydration(waterCount + 1)}
                  disabled={saving || waterCount >= 30}
                >
                  <Plus size={16} /> Add Glass (+250ml)
                </button>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => updateHydration(waterCount - 1)}
                  disabled={saving || waterCount <= 0}
                >
                  <Minus size={16} /> Remove
                </button>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => {
                    updateHydration(0)
                    showToast('Today’s hydration reset to 0', 'info')
                  }}
                  disabled={saving || waterCount === 0}
                >
                  <RotateCcw size={15} /> Reset
                </button>
              </div>
            </div>
          </div>
        </SpotlightCard>
      </TideParallax>

      <TideReveal>
        <SpotlightCard accent="cyan" hoverLift={false}>
          <div className="card-header">
            <div className="card-title">
              <span className="card-title-icon"><BarChart3 size={16} /></span>
              7-Day Hydration History
            </div>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              Teal bars indicate days reaching your {waterGoal}-glass target
            </span>
          </div>
          <div className="chart-container">
            <Bar data={chartData} options={getChartOptions(isDark)} />
          </div>
        </SpotlightCard>
      </TideReveal>

      <Toast toast={toast} />
    </>
  )
}

export default function Hydration() {
  return (
    <ProtectedLayout>
      <HydrationContent />
    </ProtectedLayout>
  )
}
