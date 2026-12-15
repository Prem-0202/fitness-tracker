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
  Calculator,
  BarChart3
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import ProtectedLayout from '../components/ProtectedLayout'
import PageHeader from '../components/PageHeader'
import '../components/ChartConfig'
import { getChartOptions } from '../components/ChartConfig'
import { TideParallax, TideReveal, TideStagger, TideStaggerItem } from '../components/TideScroll'
import { SpotlightCard, AnimatedNumber, AnimatedRing } from '../components/MotionPrimitives'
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

function DashboardContent({ onOpenMenu }) {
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

  const chartData = {
    labels: series.map(d => d.label),
    datasets: [
      {
        label: 'Calories Consumed',
        data: series.map(d => d.caloriesConsumed),
        borderColor: '#6366f1',
        backgroundColor: 'rgba(99, 102, 241, 0.16)',
        borderWidth: 2.5,
        tension: 0.42,
        fill: true,
        pointRadius: 4,
        pointHoverRadius: 6
      },
      {
        label: 'Calories Burned',
        data: series.map(d => d.caloriesBurned),
        borderColor: '#10b981',
        backgroundColor: 'rgba(16, 185, 129, 0.14)',
        borderWidth: 2.5,
        tension: 0.42,
        fill: true,
        pointRadius: 4,
        pointHoverRadius: 6
      }
    ]
  }

  const proteinPct = Math.min(100, (todayStats.proteinConsumed / (profile?.dailyProteinTarget || 150)) * 100)
  const carbsPct = Math.min(100, (todayStats.carbsConsumed / (profile?.dailyCarbsTarget || 250)) * 100)
  const fatPct = Math.min(100, (todayStats.fatConsumed / (profile?.dailyFatTarget || 65)) * 100)

  return (
    <>
      <PageHeader
        title="Wellness Studio"
        subtitle="Live biometric telemetry synced via Prisma"
        onMenuClick={onOpenMenu}
      />

      {/* Parallax Hero Banner */}
      <TideParallax offset={14}>
        <motion.div
          className="hero-banner"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        >
          <div style={{ position: 'relative', zIndex: 1 }}>
            <div className="hero-kicker">
              <Sparkles size={13} /> Daily Readiness &amp; Energy Balance
            </div>
            <h2 className="hero-title">
              {getGreeting()}, {profile?.name?.split(' ')[0] || 'Athlete'}
            </h2>
            <p className="hero-sub">
              You&apos;ve completed <strong className="mono">{weeklyStats.workoutsCompleted}</strong> workout
              {weeklyStats.workoutsCompleted === 1 ? '' : 's'} this week and burned{' '}
              <strong className="mono">{weeklyStats.totalCaloriesBurned.toLocaleString()}</strong> kcal.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', marginTop: '1.1rem' }}>
              <Link to="/fitness" className="btn btn-sm">
                <Dumbbell size={15} /> Log Workout
              </Link>
              <Link to="/nutrition" className="btn btn-outline btn-sm">
                <Utensils size={15} /> Log Meal
              </Link>
              <Link to="/hydration" className="btn btn-outline btn-sm">
                <Droplets size={15} /> Hydrate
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

          <div style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
            <AnimatedRing
              value={healthScore}
              max={100}
              size={140}
              strokeWidth={11}
              color="#6366f1"
              secondaryColor="#06b6d4"
              label="Health Score"
              sublabel="out of 100"
              idSuffix="hero-score"
            />
          </div>
        </motion.div>
      </TideParallax>

      {/* KPI Bento Grid */}
      <TideStagger className="dashboard-grid">
        <TideStaggerItem>
          <SpotlightCard accent="indigo">
            <div className="stat-top-bar indigo" />
            <div className="stat-header">
              <div className="stat-title">Calories Consumed</div>
              <div className="stat-icon indigo">
                <Utensils size={18} />
              </div>
            </div>
            <div className="stat-value">
              <AnimatedNumber value={todayStats.caloriesConsumed} />
            </div>
            <div className="stat-change">
              Target: <span className="mono">{todayStats.calorieTarget.toLocaleString()}</span> kcal
            </div>
          </SpotlightCard>
        </TideStaggerItem>

        <TideStaggerItem>
          <SpotlightCard accent="emerald">
            <div className="stat-top-bar emerald" />
            <div className="stat-header">
              <div className="stat-title">Weekly Burn</div>
              <div className="stat-icon emerald">
                <Flame size={18} />
              </div>
            </div>
            <div className="stat-value">
              <AnimatedNumber value={weeklyStats.totalCaloriesBurned} />
            </div>
            <div className="stat-change up">
              Today: <span className="mono">{todayStats.caloriesBurned}</span> kcal
            </div>
          </SpotlightCard>
        </TideStaggerItem>

        <TideStaggerItem>
          <SpotlightCard accent="cyan">
            <div className="stat-top-bar cyan" />
            <div className="stat-header">
              <div className="stat-title">Hydration Tide</div>
              <div className="stat-icon cyan">
                <Droplets size={18} />
              </div>
            </div>
            <div className="stat-value mono">
              <AnimatedNumber value={todayStats.waterGlasses} />/{todayStats.waterTarget}
            </div>
            <div className="stat-change">
              {Math.round((todayStats.waterGlasses / Math.max(1, todayStats.waterTarget)) * 100)}% •{' '}
              <span className="mono">{todayStats.waterMl}ml</span>
            </div>
          </SpotlightCard>
        </TideStaggerItem>

        <TideStaggerItem>
          <SpotlightCard accent="amber">
            <div className="stat-top-bar amber" />
            <div className="stat-header">
              <div className="stat-title">Workout Streak</div>
              <div className="stat-icon amber">
                <Zap size={18} />
              </div>
            </div>
            <div className="stat-value">
              <AnimatedNumber value={streak} suffix="d" />
            </div>
            <div style={{ display: 'flex', gap: '0.35rem', marginTop: '0.45rem' }}>
              {Array.from({ length: 7 }, (_, i) => (
                <span
                  key={i}
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: '50%',
                    background: i < Math.min(streak, 7) ? '#f59e0b' : 'var(--ring-track)',
                    boxShadow: i < Math.min(streak, 7) ? '0 0 8px rgba(245, 158, 11, 0.5)' : 'none'
                  }}
                />
              ))}
            </div>
          </SpotlightCard>
        </TideStaggerItem>
      </TideStagger>

      {/* Weekly Energy Overview Chart */}
      <TideReveal className="section-gap">
        <SpotlightCard hoverLift={false}>
          <div className="card-header">
            <div className="card-title">
              <span className="card-title-icon"><Activity size={16} /></span>
              7-Day Energy Flow (Intake vs Burn)
            </div>
            <div className="card-actions">
              <button type="button" className="btn btn-outline btn-sm" onClick={handleExportCSV}>
                <Download size={14} /> Export CSV
              </button>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => window.print()}>
                <Printer size={14} /> Print
              </button>
              <Link to="/reports" className="btn btn-sm">
                <BarChart3 size={14} /> Full Reports
              </Link>
            </div>
          </div>

          <div className="chart-container">
            {loading ? (
              <div className="loading-screen" style={{ minHeight: '260px', background: 'transparent' }}>
                <div className="spinner" />
              </div>
            ) : (
              <Line data={chartData} options={getChartOptions(isDark)} />
            )}
          </div>
        </SpotlightCard>
      </TideReveal>

      {/* Asymmetric Bento: Macro & BMI + Recent Activity */}
      <div className="bento-asymmetric">
        <TideReveal delay={0.05}>
          <SpotlightCard accent="cyan" hoverLift={false}>
            <div className="card-header">
              <div className="card-title">
                <span className="card-title-icon"><HeartPulse size={16} /></span>
                Today&apos;s Macro &amp; Body Readiness
              </div>
              <Link to="/profile" className="btn btn-outline btn-sm">
                <Calculator size={14} /> {bmi.value ? `BMI ${bmi.value}` : 'Set Metrics'}
              </Link>
            </div>

            <div style={{ display: 'grid', gap: '1.05rem' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem' }}>
                  <span style={{ fontWeight: 600 }}>Protein</span>
                  <span className="mono">
                    {todayStats.proteinConsumed}g / {profile?.dailyProteinTarget ?? 150}g
                  </span>
                </div>
                <div className="progress-container">
                  <motion.div
                    className="progress-bar"
                    style={{ background: 'var(--gradient-success)' }}
                    initial={{ width: 0 }}
                    whileInView={{ width: `${proteinPct}%` }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                  />
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem' }}>
                  <span style={{ fontWeight: 600 }}>Carbohydrates</span>
                  <span className="mono">
                    {todayStats.carbsConsumed}g / {profile?.dailyCarbsTarget ?? 250}g
                  </span>
                </div>
                <div className="progress-container">
                  <motion.div
                    className="progress-bar"
                    style={{ background: 'var(--gradient-accent)' }}
                    initial={{ width: 0 }}
                    whileInView={{ width: `${carbsPct}%` }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.9, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
                  />
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem' }}>
                  <span style={{ fontWeight: 600 }}>Healthy Fats</span>
                  <span className="mono">
                    {todayStats.fatConsumed}g / {profile?.dailyFatTarget ?? 65}g
                  </span>
                </div>
                <div className="progress-container">
                  <motion.div
                    className="progress-bar"
                    style={{ background: 'var(--gradient-warning)' }}
                    initial={{ width: 0 }}
                    whileInView={{ width: `${fatPct}%` }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.9, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
                  />
                </div>
              </div>

              <div
                style={{
                  marginTop: '0.4rem',
                  padding: '0.9rem 1rem',
                  borderRadius: '12px',
                  background: 'var(--surface-subtle)',
                  border: '1px solid var(--border)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}
              >
                <div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>
                    Body Mass Index
                  </div>
                  <div style={{ fontSize: '0.92rem', fontWeight: 600 }}>
                    {bmi.category || 'Add height & weight in Health Profile'}
                  </div>
                </div>
                <div className="mono" style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--primary-light)' }}>
                  {bmi.value ?? '--'}
                </div>
              </div>
            </div>
          </SpotlightCard>
        </TideReveal>

        <TideReveal delay={0.1}>
          <SpotlightCard accent="emerald" hoverLift={false}>
            <div className="card-header">
              <div className="card-title">
                <span className="card-title-icon"><Activity size={16} /></span>
                Recent Activity
              </div>
              <Link to="/fitness" className="btn btn-outline btn-sm">
                View All <ArrowUpRight size={14} />
              </Link>
            </div>

            {recentActivities.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2rem 1rem', color: 'var(--text-secondary)' }}>
                <p style={{ marginBottom: '0.9rem' }}>No activity logged yet today.</p>
                <Link to="/fitness" className="btn btn-sm">
                  <Dumbbell size={14} /> Log First Workout
                </Link>
              </div>
            ) : (
              <ul className="tracker-list">
                {recentActivities.map((act) => (
                  <li key={`${act.kind}-${act.id}`}>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{act.title}</div>
                      <div style={{ fontSize: '0.77rem', color: 'var(--text-secondary)' }}>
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

      {/* Achievements Shelf */}
      <TideReveal>
        <SpotlightCard accent="amber" hoverLift={false}>
          <div className="card-header">
            <div className="card-title">
              <span className="card-title-icon"><Trophy size={16} /></span>
              Milestones &amp; Achievements
            </div>
            <span className="badge badge-primary mono">
              {achievements.filter(a => a.earned).length}/{achievements.length} Unlocked
            </span>
          </div>

          <div className="achievements-grid">
            {achievements.map((b) => {
              const Icon = ACHIEVEMENT_ICONS[b.icon] || Trophy
              return (
                <motion.div
                  key={b.id}
                  className={`achievement-badge ${b.earned ? 'earned' : 'locked'}`}
                  whileHover={{ y: -3, scale: 1.02 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                >
                  <div className="badge-icon-wrap">
                    <Icon size={20} />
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
