import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import Lenis from 'lenis'
import {
  motion,
  useScroll,
  useSpring,
  useTransform,
  AnimatePresence
} from 'framer-motion'
import { ArrowUp, Waves } from 'lucide-react'

const TideScrollContext = createContext({ scrollToTop: () => {} })

export function useTideScroll() {
  return useContext(TideScrollContext)
}

export function TideScrollProvider({ children }) {
  const lenisRef = useRef(null)
  const { pathname } = useLocation()

  useEffect(() => {
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (prefersReduced) return

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
      wheelMultiplier: 0.95,
      touchMultiplier: 1.4
    })

    lenisRef.current = lenis
    let rafId = 0

    function raf(time) {
      lenis.raf(time)
      rafId = requestAnimationFrame(raf)
    }
    rafId = requestAnimationFrame(raf)

    return () => {
      cancelAnimationFrame(rafId)
      lenis.destroy()
      lenisRef.current = null
    }
  }, [])

  useEffect(() => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true })
    } else {
      window.scrollTo(0, 0)
    }
  }, [pathname])

  const scrollToTop = () => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { duration: 1.1 })
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  return (
    <TideScrollContext.Provider value={{ scrollToTop }}>
      {children}
    </TideScrollContext.Provider>
  )
}

export function TideScrollIndicator() {
  const { scrollYProgress, scrollY } = useScroll()
  const { scrollToTop } = useTideScroll()
  const scaleX = useSpring(scrollYProgress, { stiffness: 180, damping: 28, restDelta: 0.001 })
  const [showFloating, setShowFloating] = useState(false)
  const [percent, setPercent] = useState(0)

  useEffect(() => {
    const unsubY = scrollY.on('change', (latest) => setShowFloating(latest > 180))
    const unsubP = scrollYProgress.on('change', (latest) => setPercent(Math.round(latest * 100)))
    return () => {
      unsubY()
      unsubP()
    }
  }, [scrollY, scrollYProgress])

  return (
    <>
      <div className="tide-progress-track" aria-hidden="true">
        <motion.div className="tide-progress-fill" style={{ scaleX }} />
      </div>

      <AnimatePresence>
        {showFloating && (
          <motion.button
            type="button"
            className="tide-scroll-pill"
            onClick={scrollToTop}
            initial={{ opacity: 0, y: 24, scale: 0.85 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.85 }}
            whileHover={{ scale: 1.06, y: -2 }}
            whileTap={{ scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 360, damping: 26 }}
            title="Scroll back to top"
          >
            <Waves size={14} className="tide-pill-wave" />
            <span className="mono">{percent}%</span>
            <ArrowUp size={14} />
          </motion.button>
        )}
      </AnimatePresence>
    </>
  )
}

export function TideParallax({ children, offset = 24, className = '', style = {} }) {
  const ref = useRef(null)
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start']
  })
  const rawY = useTransform(scrollYProgress, [0, 1], [-offset, offset])
  const y = useSpring(rawY, { stiffness: 140, damping: 26 })

  return (
    <div ref={ref} className={className} style={{ position: 'relative', ...style }}>
      <motion.div style={{ y }}>{children}</motion.div>
    </div>
  )
}

export function TideHorizonDivider() {
  const ref = useRef(null)
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start 95%', 'end 30%']
  })
  const pathLength = useSpring(scrollYProgress, { stiffness: 120, damping: 24 })

  return (
    <div ref={ref} style={{ margin: '0.25rem 0 1.35rem', height: '24px', overflow: 'hidden' }} aria-hidden="true">
      <svg viewBox="0 0 1200 28" preserveAspectRatio="none" style={{ width: '100%', height: '100%' }}>
        <defs>
          <linearGradient id="tideHorizonGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="var(--volt)" stopOpacity="0.15" />
            <stop offset="50%" stopColor="var(--cyan)" stopOpacity="0.7" />
            <stop offset="100%" stopColor="var(--emerald)" stopOpacity="0.15" />
          </linearGradient>
        </defs>
        <path
          d="M 0 14 Q 150 2 300 14 T 600 14 T 900 14 T 1200 14"
          fill="none"
          stroke="var(--border)"
          strokeWidth="1"
        />
        <motion.path
          d="M 0 14 Q 150 2 300 14 T 600 14 T 900 14 T 1200 14"
          fill="none"
          stroke="url(#tideHorizonGrad)"
          strokeWidth="2"
          style={{ pathLength }}
        />
      </svg>
    </div>
  )
}

export function TideReveal({
  children,
  delay = 0,
  y = 24,
  scale = 0.985,
  className = '',
  style = {}
}) {
  return (
    <motion.div
      className={className}
      style={style}
      initial={{ opacity: 0, y, scale, filter: 'blur(5px)' }}
      whileInView={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: 0.58, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  )
}

export function TideStagger({ children, className = '', stagger = 0.055, style = {} }) {
  return (
    <motion.div
      className={className}
      style={style}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.06 }}
      variants={{
        hidden: {},
        visible: { transition: { staggerChildren: stagger } }
      }}
    >
      {children}
    </motion.div>
  )
}

export function TideStaggerItem({ children, className = '', style = {} }) {
  return (
    <motion.div
      className={className}
      style={style}
      variants={{
        hidden: { opacity: 0, y: 18, scale: 0.975, filter: 'blur(4px)' },
        visible: {
          opacity: 1,
          y: 0,
          scale: 1,
          filter: 'blur(0px)',
          transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] }
        }
      }}
    >
      {children}
    </motion.div>
  )
}

export function TideWaveMeter({ percentage = 0, label = '', sublabel = '' }) {
  const clamped = Math.max(0, Math.min(100, percentage))
  const fillY = 172 - (clamped / 100) * 174

  return (
    <div className="tide-wave-meter">
      <svg viewBox="0 0 180 180" className="tide-wave-svg" role="img" aria-label={`Hydration ${clamped}%`}>
        <defs>
          <linearGradient id="tideWaterGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#67e8f9" stopOpacity="0.95" />
            <stop offset="55%" stopColor="#06b6d4" stopOpacity="0.96" />
            <stop offset="100%" stopColor="#0284c7" stopOpacity="0.98" />
          </linearGradient>
          <clipPath id="tideCircleClip">
            <circle cx="90" cy="90" r="80" />
          </clipPath>
        </defs>

        <circle cx="90" cy="90" r="84" fill="none" stroke="rgba(34, 211, 238, 0.25)" strokeWidth="2" />
        <circle cx="90" cy="90" r="80" fill="rgba(34, 211, 238, 0.05)" />

        <g clipPath="url(#tideCircleClip)">
          <motion.g
            animate={{ y: fillY }}
            transition={{ type: 'spring', stiffness: 90, damping: 16 }}
          >
            <motion.path
              d="M -180 10 Q -135 -4 -90 10 T 0 10 T 90 10 T 180 10 T 270 10 T 360 10 L 360 220 L -180 220 Z"
              fill="rgba(34, 211, 238, 0.38)"
              animate={{ x: [0, 180] }}
              transition={{ repeat: Infinity, duration: 5.5, ease: 'linear' }}
            />
            <motion.path
              d="M -180 12 Q -135 24 -90 12 T 0 12 T 90 12 T 180 12 T 270 12 T 360 12 L 360 220 L -180 220 Z"
              fill="url(#tideWaterGrad)"
              animate={{ x: [180, 0] }}
              transition={{ repeat: Infinity, duration: 4.1, ease: 'linear' }}
            />
          </motion.g>
        </g>

        <path
          d="M 38 56 A 64 64 0 0 1 82 26"
          fill="none"
          stroke="rgba(255,255,255,0.38)"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>

      <div className="tide-wave-overlay">
        <span className="tide-wave-value mono">{Math.round(clamped)}%</span>
        {label && <span className="tide-wave-label">{label}</span>}
        {sublabel && <span className="tide-wave-sub">{sublabel}</span>}
      </div>
    </div>
  )
}
