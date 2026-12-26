import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'

const DURATION_MS = 2200
const HOLD_AT_COMPLETE_MS = 250
const EXIT_EASE = [0.22, 1, 0.36, 1]

/** Minimalist full-screen preloader synchronized to 1% -> 100% progress. */
export default function Preloader() {
  const [visible, setVisible] = useState(true)
  const [percent, setPercent] = useState(1)
  const [runId, setRunId] = useState(0)
  const lastPathRef = useRef(window.location.pathname)

  const restart = useCallback(() => {
    setPercent(1)
    setVisible(true)
    setRunId((id) => id + 1)
  }, [])

  // Replay on browser back/forward cache restore or pathname navigation.
  useEffect(() => {
    const onPageShow = (event) => {
      if (event.persisted) restart()
    }

    const onPopState = () => {
      const nextPath = window.location.pathname
      if (nextPath !== lastPathRef.current) {
        lastPathRef.current = nextPath
        restart()
      }
    }

    window.addEventListener('pageshow', onPageShow)
    window.addEventListener('popstate', onPopState)
    return () => {
      window.removeEventListener('pageshow', onPageShow)
      window.removeEventListener('popstate', onPopState)
    }
  }, [restart])

  // Drive the percentage sequentially from 1 to 100.
  useEffect(() => {
    if (!visible) return undefined

    let current = 1
    let timeoutId = 0
    const stepMs = DURATION_MS / 99

    setPercent(1)

    const intervalId = window.setInterval(() => {
      current += 1
      setPercent(current)

      if (current >= 100) {
        window.clearInterval(intervalId)
        timeoutId = window.setTimeout(() => setVisible(false), HOLD_AT_COMPLETE_MS)
      }
    }, stepMs)

    return () => {
      window.clearInterval(intervalId)
      window.clearTimeout(timeoutId)
    }
  }, [runId, visible])

  // Prevent background scrolling while the preloader covers the viewport.
  useEffect(() => {
    if (!visible) return undefined
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [visible])

  const progress = percent / 100

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="preloader"
          role="status"
          aria-live="off"
          aria-label="Loading Muhammad Hashir portfolio"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.55, ease: EXIT_EASE } }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-bg px-6 select-none"
        >
          <span className="sr-only">Loading portfolio, {percent}%</span>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0, transition: { duration: 0.45, ease: EXIT_EASE } }}
            exit={{ opacity: 0, y: -10, scale: 0.985, transition: { duration: 0.4, ease: EXIT_EASE } }}
            className="flex w-full max-w-md flex-col items-center"
          >
            <div
              aria-hidden="true"
              className="inline-flex items-baseline justify-center pl-4 sm:pl-7"
            >
              <span className="font-display text-[clamp(5.25rem,18vw,10.5rem)] font-extrabold leading-none tracking-tight tabular-nums text-fg">
                {percent}
              </span>
              <span className="ml-2 font-display text-[clamp(2rem,6vw,3.5rem)] font-light leading-none text-accent sm:ml-3">
                %
              </span>
            </div>

            <div
              aria-hidden="true"
              className="mt-5 h-[2px] w-[min(22rem,78vw)] overflow-hidden rounded-full bg-line/10 sm:mt-6"
            >
              <div
                className="h-full w-full origin-left bg-accent will-change-transform"
                style={{ transform: `scaleX(${progress})` }}
              />
            </div>

            <p className="mt-6 text-center font-sans text-[10px] font-semibold uppercase tracking-[0.26em] text-fg sm:mt-7 sm:text-[11px] sm:tracking-[0.32em]">
              CRAFTING DIGITAL EXPERIENCES
            </p>

            <p className="mt-3 text-center font-sans text-[10px] font-medium tracking-[0.16em] text-accent/80 sm:mt-3.5 sm:text-[11px] sm:tracking-[0.2em]">
              Muhammad Hashir © 2026
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
