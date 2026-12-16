import { useState, useEffect, useCallback } from 'react'
import { Bar } from 'react-chartjs-2'
import { motion } from 'framer-motion'
import { Droplets, Plus, Minus, RotateCcw, BarChart3, GlassWater } from 'lucide-react'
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
  TideWaveMeter
} from '../components/TideScroll'
import { SpotlightCard, AnimatedNumber } from '../components/MotionPrimitives'
import { useToast, Toast } from '../utils/toast'
import { getLocalDateKey } from '../utils/date'

function HydrationContent() {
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
        setWaterCount(json.data?.length > 0 ? json.data[0].glasses ?? 0 : 0)
        setWeeklySeries(json.weeklySeries || [])
      }
    } catch {
      showToast('Failed to load hydration logs', 'error')
    }
  }, [token, showToast])

  useEffect(() => {
    fetchHydrationData()
    const onRefresh = () => fetchHydrationData()
    window.addEventListener('trackbuddy:data-updated', onRefresh)
    return () => window.removeEventListener('trackbuddy:data-updated', onRefresh)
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
          d.glasses >= waterGoal ? 'rgba(34, 211, 238, 0.88)' : 'rgba(200, 255, 0, 0.55)'
        ),
        borderRadius: 10,
        borderSkipped: false
      }
    ]
  }

  return (
    <>
      <PageHeader
        kicker="Fluid Balance"
        title="Tide Hydration"
        subtitle={`Target: ${waterGoal} glasses (${(waterGoal * 0.25).toFixed(1)}L daily)`}
      />

      {/* Immersive Tide Sanctuary */}
      <TideParallax offset={12} className="section-gap">
        <SpotlightCard accent="cyan" hoverLift={false}>
          <div className="card-header">
            <div className="card-title">
              <span className="card-title-icon"><Droplets size={15} /></span>
              Live Tide Vessel
            </div>
            <span className="badge badge-cyan mono">{waterCount * 250} ml today</span>
          </div>

          <div className="bento-two" style={{ alignItems: 'center', marginBottom: 0 }}>
            <div style={{ padding: '0.5rem 0', textAlign: 'center' }}>
              <TideWaveMeter
                percentage={pct}
                label={`${waterCount} / ${waterGoal} glasses`}
                sublabel={`${waterCount * 250} ml`}
              />
            </div>

            <div>
              <div style={{ textAlign: 'center', fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
                Tap any vessel to set exact glass count
              </div>
              <div className="water-glasses">
                {Array.from({ length: Math.max(waterGoal, waterCount) }, (_, i) => (
                  <motion.button
                    key={i + 1}
                    type="button"
                    className={`water-glass ${i < waterCount ? 'filled' : ''}`}
                    onClick={() => updateHydration(i + 1)}
                    whileHover={{ y: -5, scale: 1.06 }}
                    whileTap={{ scale: 0.94 }}
                    aria-label={`Set ${i + 1} glasses`}
                    title={`${i + 1} glass${i === 0 ? '' : 'es'} (${(i + 1) * 250}ml)`}
                  />
                ))}
              </div>

              <div style={{ textAlign: 'center', margin: '0.85rem 0', fontSize: '1.1rem', fontWeight: 800 }}>
                <AnimatedNumber value={waterCount} /> / {waterGoal} glasses •{' '}
                <AnimatedNumber value={waterCount * 250} suffix=" ml" />
              </div>

              <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '0.55rem' }}>
                <button
                  type="button"
                  className="btn btn-cyan"
                  onClick={() => updateHydration(waterCount + 1)}
                  disabled={saving || waterCount >= 30}
                >
                  <Plus size={15} /> +1 Glass (250ml)
                </button>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => updateHydration(waterCount + 2)}
                  disabled={saving || waterCount >= 29}
                >
                  <GlassWater size={15} /> +1 Bottle (500ml)
                </button>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => updateHydration(waterCount - 1)}
                  disabled={saving || waterCount <= 0}
                >
                  <Minus size={15} /> -1
                </button>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => {
                    updateHydration(0)
                    showToast('Hydration reset to 0', 'info')
                  }}
                  disabled={saving || waterCount === 0}
                >
                  <RotateCcw size={14} /> Reset
                </button>
              </div>
            </div>
          </div>
        </SpotlightCard>
      </TideParallax>

      <TideHorizonDivider />

      <TideReveal>
        <SpotlightCard accent="cyan" hoverLift={false}>
          <div className="card-header">
            <div className="card-title">
              <span className="card-title-icon"><BarChart3 size={15} /></span>
              7-Day Hydration Consistency
            </div>
            <span className="mono" style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
              Cyan bars = {waterGoal}+ glass goal met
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
