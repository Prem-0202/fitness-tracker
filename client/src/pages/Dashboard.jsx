import { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { Line } from 'react-chartjs-2'
import { motion } from 'framer-motion'
import {
  Flame,
  Utensils,
  Droplets,
  Zap,
  HeartPulse,
  Trophy,
  Dumbbell,
  Activity,
  Sparkles,
  Download,
  Printer,
  RefreshCw,
  ArrowUpRight,
  BarChart3
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import ProtectedLayout from '../components/ProtectedLayout'
import '../components/ChartConfig'
import { getChartOptions } from '../components/ChartConfig'
import {
  TideParallax,
  TideHorizonDivider,
  TideReveal,
  TideStagger,
  TideStaggerItem
} from '../components/TideScroll'
import { SpotlightCard, AnimatedNumber, ConcentricRings } from '../components/MotionPrimitives'
import { useToast, Toast } from '../utils/toast'
import { getLocalDateKey } from '../utils/date'

const ACHIEVEMENT_ICONS = {
  sparkles: Sparkles,
  dumbbell: Dumbbell,
  trophy: Trophy,
  flame: Flame,
  zap: Zap,
  droplets: Droplets,
  activity: Activity
}

function getGreeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

function DashboardContent() {
  const { user, token } = useAuth()
  const { isDark } = useTheme()
  const { toast, showToast } = useToast()
  const [dash, setDash] = useState(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const loadDashboard = useCallback(
    async (silent = false) => {
      if (!token) return
      if (!silent) setLoading(true)
      else setRefreshing(true)

      try {
        const res = await fetch('/api/users/dashboard', {
          headers: { Authorization: `Bearer ${token}` }
        })
        const json = await res.json()
        if (json.success) {
          setDash(json.data)
        } else {
          showToast(json.message || 'Could not load dashboard metrics', 'error')
        }
      } catch {
        showToast('Network error loading dashboard', 'error')
      } finally {
        setLoading(false)
        setRefreshing(false)
      }
    },
    [token, showToast]
  )

  useEffect(() => {
    loadDashboard()
    const onRefresh = () => loadDashboard(true)
    window.addEventListener('trackbuddy:data-updated', onRefresh)
    return () => window.removeEventListener('trackbuddy:data-updated', onRefresh)
  }, [loadDashboard])

  function handleExportCSV() {
    const series = dash?.weeklySeries || []
    const rows = [
      ['Date', 'Day', 'Calories Consumed', 'Calories Burned', 'Water (glasses)'],
      ...series.map(d => [d.date, d.label, d.caloriesConsumed, d.caloriesBurned, d.waterGlasses])
    ]
    const csv = rows.map(r => r.join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `trackbuddy-weekly-${getLocalDateKey()}.csv`
    link.click()
    showToast('Weekly telemetry CSV exported', 'success')
  }

  const profile = dash?.user || user
  const todayStats = dash?.todayStats || {
    caloriesConsumed: 0,
    proteinConsumed: 0,
    carbsConsumed: 0,
    fatConsumed: 0,
    caloriesBurned: 0,
    workoutsToday: 0,
    waterGlasses: 0,
    waterMl: 0,
    waterTarget: 8,
    calorieTarget: profile?.dailyCalorieTarget ?? 2000
  }
  const weeklyStats = dash?.weeklyStats || {
    workoutsCompleted: 0,
    totalCaloriesBurned: 0,
    totalDuration: 0,
    averageWorkoutDuration: 0
  }
  const healthScore = dash?.healthScore ?? 0
  const streak = dash?.streak ?? 0
  const bmi = dash?.bmi || { value: null, category: null }
  const series = dash?.weeklySeries || []
  const achievements = dash?.achievements || []
  const recentActivities = dash?.recentActivities || []

  const calPct = Math.min(100, (todayStats.caloriesConsumed / Math.max(1, todayStats.calorieTarget)) * 100)
  const hydroPct = Math.min(100, (todayStats.waterGlasses / Math.max(1, todayStats.waterTarget)) * 100)

  const totalMacroG = Math.max(1, todayStats.proteinConsumed + todayStats.carbsConsumed + todayStats.fatConsumed)
  const pShare = Math.round((todayStats.proteinConsumed / totalMacroG) * 100)
  const cShare = Math.round((todayStats.carbsConsumed / totalMacroG) * 100)
  const fShare = Math.max(0, 100 - pShare - cShare)

  const chartData = {
    labels: series.map(d => d.label),
    datasets: [
      {
        label: 'Intake (kcal)',
        data: series.map(d => d.caloriesConsumed),
        borderColor: isDark ? '#c8ff00' : '#111827',
        backgroundColor: isDark ? 'rgba(200, 255, 0, 0.12)' : 'rgba(17, 24, 39, 0.08)',
        borderWidth: 2.5,
        tension: 0.42,
        fill: true,
        pointRadius: 4,
        pointHoverRadius: 6
      },
      {
        label: 'Burned (kcal)',
        data: series.map(d => d.caloriesBurned),
        borderColor: '#22d3ee',
        backgroundColor: 'rgba(34, 211, 238, 0.12)',
        borderWidth: 2.5,
        tension: 0.42,
        fill: true,
        pointRadius: 4,
        pointHoverRadius: 6
      }
    ]
  }

  return (
    <>
      {/* Editorial Hero Stage with Concentric Readiness Rings */}
      <TideParallax offset={14}>
        <motion.section
          className="hero-stage"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        >
          <div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
              <span className="hero-pill-chip">
                <Sparkles size={12} color="#c8ff00" /> LIVE TELEMETRY
              </span>
              <span className="hero-pill-chip" style={{ textTransform: 'capitalize' }}>
                Goal: {(profile?.fitnessGoals || 'maintenance').replace(/_/g, ' ')}
              </span>
            </div>

            <h1 className="hero-headline">
              {getGreeting()},{' '}
              <span className="accent-word">{profile?.name?.split(' ')[0] || 'Athlete'}.</span>
            </h1>

            <p className="hero-sub">
              You&apos;ve logged <strong className="mono">{weeklyStats.workoutsCompleted}</strong> session
              {weeklyStats.workoutsCompleted === 1 ? '' : 's'} this week with{' '}
              <strong className="mono">{weeklyStats.totalCaloriesBurned.toLocaleString()}</strong> kcal burned.
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', marginTop: '1.35rem' }}>
              <Link to="/fitness" className="btn btn-sm">
                <Dumbbell size={15} /> Log Workout
              </Link>
              <Link to="/nutrition" className="btn btn-outline btn-sm">
                <Utensils size={15} /> Log Meal
              </Link>
              <Link to="/hydration" className="btn btn-outline btn-sm">
                <Droplets size={15} /> Log Water
              </Link>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => loadDashboard(true)}
                disabled={refreshing}
              >
                <RefreshCw size={14} className={refreshing ? 'spin-icon' : ''} /> Sync
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem' }}>
            <ConcentricRings score={healthScore} caloriesPct={calPct} hydrationPct={hydroPct} size={192} />
            <div style={{ display: 'flex', gap: '0.9rem', fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#c8ff00' }} /> Score
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#34d399' }} /> Intake
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#22d3ee' }} /> Tide
              </span>
            </div>
          </div>
        </motion.section>
      </TideParallax>

      {/* 4-Column KPI Bento Strip */}
      <TideStagger className="bento-kpi-grid">
        <TideStaggerItem>
          <SpotlightCard accent="volt">
            <div className="kpi-top">
              <span className="kpi-label">Daily Intake</span>
              <span className="kpi-badge volt"><Utensils size={16} /></span>
            </div>
            <div className="kpi-value"><AnimatedNumber value={todayStats.caloriesConsumed} /></div>
            <div className="kpi-foot">
              <span>Target <span className="mono">{todayStats.calorieTarget.toLocaleString()}</span></span>
              <span className="mono" style={{ color: 'var(--volt)' }}>{Math.round(calPct)}%</span>
            </div>
          </SpotlightCard>
        </TideStaggerItem>

        <TideStaggerItem>
          <SpotlightCard accent="ember">
            <div className="kpi-top">
              <span className="kpi-label">Weekly Burn</span>
              <span className="kpi-badge ember"><Flame size={16} /></span>
            </div>
            <div className="kpi-value"><AnimatedNumber value={weeklyStats.totalCaloriesBurned} /></div>
            <div className="kpi-foot">
              <span>Today <span className="mono">{todayStats.caloriesBurned}</span> cal</span>
              <span className="mono" style={{ color: 'var(--emerald)' }}>{weeklyStats.totalDuration}m</span>
            </div>
          </SpotlightCard>
        </TideStaggerItem>

        <TideStaggerItem>
          <SpotlightCard accent="cyan">
            <div className="kpi-top">
              <span className="kpi-label">Hydration Tide</span>
              <span className="kpi-badge cyan"><Droplets size={16} /></span>
            </div>
            <div className="kpi-value mono">
              <AnimatedNumber value={todayStats.waterGlasses} />/{todayStats.waterTarget}
            </div>
            <div className="kpi-foot">
              <span className="mono">{todayStats.waterMl} ml</span>
              <span className="mono" style={{ color: 'var(--cyan)' }}>{Math.round(hydroPct)}%</span>
            </div>
          </SpotlightCard>
        </TideStaggerItem>

        <TideStaggerItem>
          <SpotlightCard accent="amber">
            <div className="kpi-top">
              <span className="kpi-label">Active Streak</span>
              <span className="kpi-badge amber"><Zap size={16} /></span>
            </div>
            <div className="kpi-value"><AnimatedNumber value={streak} suffix="d" /></div>
            <div style={{ display: 'flex', gap: '0.35rem', marginTop: '0.35rem' }}>
              {Array.from({ length: 7 }, (_, i) => (
                <span
                  key={i}
                  style={{
                    flex: 1,
                    height: 6,
                    borderRadius: 99,
                    background: i < Math.min(streak, 7) ? 'var(--amber)' : 'var(--ring-track)'
                  }}
                />
              ))}
            </div>
          </SpotlightCard>
        </TideStaggerItem>
      </TideStagger>

      <TideHorizonDivider />

      {/* Energy Flow Chart */}
      <TideReveal className="section-gap">
        <SpotlightCard hoverLift={false}>
          <div className="card-header">
            <div className="card-title">
              <span className="card-title-icon"><Activity size={16} /></span>
              7-Day Energy Flow
            </div>
            <div className="card-actions">
              <button type="button" className="btn btn-outline btn-sm" onClick={handleExportCSV}>
                <Download size={14} /> CSV
              </button>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => window.print()}>
                <Printer size={14} /> Print
              </button>
              <Link to="/reports" className="btn btn-sm">
                <BarChart3 size={14} /> Analytics
              </Link>
            </div>
          </div>

          <div className="chart-container">
            {loading ? (
              <div className="loading-screen" style={{ minHeight: '250px', background: 'transparent' }}>
                <div className="spinner" />
              </div>
            ) : (
              <Line data={chartData} options={getChartOptions(isDark)} />
            )}
          </div>
        </SpotlightCard>
      </TideReveal>

      {/* Macro Balance + Recent Activity */}
      <div className="bento-asymmetric">
        <TideReveal delay={0.04}>
          <SpotlightCard accent="emerald" hoverLift={false}>
            <div className="card-header">
              <div className="card-title">
                <span className="card-title-icon"><HeartPulse size={16} /></span>
                Macro Split &amp; Body Index
              </div>
              <Link to="/profile" className="btn btn-outline btn-sm">
                {bmi.value ? `BMI ${bmi.value}` : 'Set Biometrics'} <ArrowUpRight size={14} />
              </Link>
            </div>

            <div className="macro-ratio-bar" aria-label="Macro ratio distribution">
              <div style={{ width: `${pShare || 33}%`, background: '#34d399' }} />
              <div style={{ width: `${cShare || 34}%`, background: '#22d3ee' }} />
              <div style={{ width: `${fShare || 33}%`, background: '#fbbf24' }} />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem', marginBottom: '1.15rem' }}>
              <div className="progress-card" style={{ padding: '0.85rem' }}>
                <div className="mono" style={{ fontWeight: 800, color: 'var(--emerald)', fontSize: '1.15rem' }}>
                  {todayStats.proteinConsumed}g
                </div>
                <div className="progress-label">Protein / {profile?.dailyProteinTarget ?? 150}g</div>
              </div>
              <div className="progress-card" style={{ padding: '0.85rem' }}>
                <div className="mono" style={{ fontWeight: 800, color: 'var(--cyan)', fontSize: '1.15rem' }}>
                  {todayStats.carbsConsumed}g
                </div>
                <div className="progress-label">Carbs / {profile?.dailyCarbsTarget ?? 250}g</div>
              </div>
              <div className="progress-card" style={{ padding: '0.85rem' }}>
                <div className="mono" style={{ fontWeight: 800, color: 'var(--amber)', fontSize: '1.15rem' }}>
                  {todayStats.fatConsumed}g
                </div>
                <div className="progress-label">Fat / {profile?.dailyFatTarget ?? 65}g</div>
              </div>
            </div>

            <div
              style={{
                padding: '0.9rem 1rem',
                borderRadius: '14px',
                background: 'var(--bg-subtle)',
                border: '1px solid var(--border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}
            >
              <div>
                <div className="kpi-label">Body Mass Index</div>
                <div style={{ fontWeight: 600, fontSize: '0.9rem', marginTop: '0.15rem' }}>
                  {bmi.category || 'Configure height & weight in Profile'}
                </div>
              </div>
              <div className="mono" style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--volt)' }}>
                {bmi.value ?? '--'}
              </div>
            </div>
          </SpotlightCard>
        </TideReveal>

        <TideReveal delay={0.08}>
          <SpotlightCard accent="cyan" hoverLift={false}>
            <div className="card-header">
              <div className="card-title">
                <span className="card-title-icon"><Activity size={16} /></span>
                Recent Telemetry
              </div>
              <Link to="/fitness" className="btn btn-outline btn-sm">
                Training Log <ArrowUpRight size={14} />
              </Link>
            </div>

            {recentActivities.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2.2rem 1rem', color: 'var(--text-secondary)' }}>
                <p style={{ marginBottom: '0.85rem' }}>No workouts or meals logged yet.</p>
                <Link to="/fitness" className="btn btn-sm">
                  <Dumbbell size={14} /> Log First Session
                </Link>
              </div>
            ) : (
              <ul className="tracker-list">
                {recentActivities.map(act => (
                  <li key={`${act.kind}-${act.id}`}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>{act.title}</div>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                        {act.subtitle} • {new Date(act.date).toLocaleDateString()}
                      </div>
                    </div>
                    <span className={`badge ${act.kind === 'workout' ? 'badge-success' : 'badge-primary'} mono`}>
                      {act.metric}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </SpotlightCard>
        </TideReveal>
      </div>

      {/* Achievements */}
      <TideReveal>
        <SpotlightCard accent="amber" hoverLift={false}>
          <div className="card-header">
            <div className="card-title">
              <span className="card-title-icon"><Trophy size={16} /></span>
              Milestones &amp; Badges
            </div>
            <span className="badge badge-primary mono">
              {achievements.filter(a => a.earned).length}/{achievements.length} Earned
            </span>
          </div>

          <div className="achievements-grid">
            {achievements.map(b => {
              const Icon = ACHIEVEMENT_ICONS[b.icon] || Trophy
              return (
                <motion.div
                  key={b.id}
                  className={`achievement-badge ${b.earned ? 'earned' : 'locked'}`}
                  whileHover={{ y: -3, scale: 1.02 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                >
                  <div className="badge-icon-wrap">
                    <Icon size={19} />
                  </div>
                  <div className="badge-title">{b.title}</div>
                  <div className="badge-desc">{b.desc}</div>
                </motion.div>
              )
            })}
          </div>
        </SpotlightCard>
      </TideReveal>

      <Toast toast={toast} />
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
