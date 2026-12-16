import { useEffect, useRef, useState } from 'react'
import { motion, animate, useMotionValue, useTransform } from 'framer-motion'

export function SpotlightCard({
  children,
  className = '',
  style = {},
  accent = 'volt',
  hoverLift = true,
  onClick
}) {
  const cardRef = useRef(null)
  const [coords, setCoords] = useState({ x: 50, y: 50, active: false })

  const handleMouseMove = (e) => {
    if (!cardRef.current) return
    const rect = cardRef.current.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100
    setCoords({ x, y, active: true })
  }

  return (
    <motion.div
      ref={cardRef}
      className={`spotlight-card spotlight-${accent} ${className}`}
      style={{
        '--spot-x': `${coords.x}%`,
        '--spot-y': `${coords.y}%`,
        '--spot-opacity': coords.active ? 1 : 0,
        ...style
      }}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setCoords(c => ({ ...c, active: false }))}
      whileHover={hoverLift ? { y: -3 } : undefined}
      transition={{ type: 'spring', stiffness: 320, damping: 24 }}
      onClick={onClick}
    >
      <div className="spotlight-glow" aria-hidden="true" />
      <div className="spotlight-inner">{children}</div>
    </motion.div>
  )
}

export function AnimatedNumber({ value = 0, decimals = 0, prefix = '', suffix = '', className = '' }) {
  const numeric = Number(value) || 0
  const motionVal = useMotionValue(0)
  const rounded = useTransform(motionVal, (latest) => {
    if (decimals > 0) return latest.toFixed(decimals)
    return Math.round(latest).toLocaleString()
  })
  const [display, setDisplay] = useState(() =>
    decimals > 0 ? numeric.toFixed(decimals) : Math.round(numeric).toLocaleString()
  )

  useEffect(() => {
    const controls = animate(motionVal, numeric, {
      duration: 0.9,
      ease: [0.22, 1, 0.36, 1]
    })
    const unsub = rounded.on('change', (v) => setDisplay(v))
    return () => {
      controls.stop()
      unsub()
    }
  }, [numeric, motionVal, rounded])

  return (
    <span className={`mono tabular-nums ${className}`}>
      {prefix}
      {display}
      {suffix}
    </span>
  )
}

export function AnimatedRing({
  value = 0,
  max = 100,
  size = 140,
  strokeWidth = 10,
  color = '#c8ff00',
  secondaryColor = '#22d3ee',
  label = '',
  sublabel = '',
  idSuffix = 'ring'
}) {
  const pct = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const gradId = `ringGrad-${idSuffix}`

  return (
    <div className="animated-ring-wrap" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="animated-ring-svg">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={color} />
            <stop offset="100%" stopColor={secondaryColor} />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--ring-track)"
          strokeWidth={strokeWidth}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          whileInView={{ strokeDashoffset: circumference * (1 - pct) }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 1.15, ease: [0.22, 1, 0.36, 1] }}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div className="animated-ring-center">
        <span className="animated-ring-value mono">
          <AnimatedNumber value={value} />
        </span>
        {label && <span className="animated-ring-label">{label}</span>}
        {sublabel && <span className="animated-ring-sub">{sublabel}</span>}
      </div>
    </div>
  )
}

export function ConcentricRings({
  score = 0,
  caloriesPct = 0,
  hydrationPct = 0,
  size = 192
}) {
  const rings = [
    { r: 82, pct: Math.min(1, Math.max(0, score / 100)), color: '#c8ff00', width: 11 },
    { r: 65, pct: Math.min(1, Math.max(0, caloriesPct / 100)), color: '#34d399', width: 10 },
    { r: 49, pct: Math.min(1, Math.max(0, hydrationPct / 100)), color: '#22d3ee', width: 9 }
  ]

  return (
    <div className="animated-ring-wrap" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox="0 0 192 192">
        {rings.map((ring, idx) => {
          const c = 2 * Math.PI * ring.r
          return (
            <g key={idx}>
              <circle
                cx={96}
                cy={96}
                r={ring.r}
                fill="none"
                stroke="var(--ring-track)"
                strokeWidth={ring.width}
              />
              <motion.circle
                cx={96}
                cy={96}
                r={ring.r}
                fill="none"
                stroke={ring.color}
                strokeWidth={ring.width}
                strokeLinecap="round"
                strokeDasharray={c}
                initial={{ strokeDashoffset: c }}
                animate={{ strokeDashoffset: c * (1 - ring.pct) }}
                transition={{ duration: 1.1, delay: idx * 0.12, ease: [0.22, 1, 0.36, 1] }}
                transform="rotate(-90 96 96)"
              />
            </g>
          )
        })}
      </svg>
      <div className="animated-ring-center">
        <span className="animated-ring-value mono" style={{ fontSize: '2.1rem' }}>
          <AnimatedNumber value={score} />
        </span>
        <span className="animated-ring-label">Readiness</span>
      </div>
    </div>
  )
}

export function SegmentedControl({ options, value, onChange, layoutId = 'segmented-pill' }) {
  return (
    <div className="segmented-control" role="tablist">
      {options.map((opt) => {
        const active = opt.value === value
        const Icon = opt.icon
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            className={`segmented-btn ${active ? 'active' : ''}`}
            onClick={() => onChange(opt.value)}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                className="segmented-pill"
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              />
            )}
            <span className="segmented-content">
              {Icon && <Icon size={14} />}
              <span>{opt.label}</span>
              {opt.badge !== undefined && <span className="segmented-badge">{opt.badge}</span>}
            </span>
          </button>
        )
      })}
    </div>
  )
}

export function PageTransition({ children }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  )
}
