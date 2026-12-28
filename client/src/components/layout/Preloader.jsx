import { useCallback, useEffect, useRef, useState } from 'react'
import { animate, motion, useMotionValue, useTransform } from 'framer-motion'

const COUNT_DURATION = 2.6
const HOLD_DURATION = 0.25
const EXIT_DURATION = 0.9

// Gentle start that smoothly accelerates into 100%.
const COUNT_EASE = [0.35, 0, 0.75, 0.15]
// Smooth cinematic easing for synchronized split exit.
const EXIT_EASE = [0.76, 0, 0.24, 1]

/** Minimalist full-screen preloader driven by two synchronized Framer Motion values. */
export default function Preloader({ onComplete }) {
  const [mounted, setMounted] = useState(true)
  const [runId, setRunId] = useState(0)
  const numberRef = useRef(null)
  const lastPathRef = useRef(window.location.pathname)
  const onCompleteRef = useRef(onComplete)

  useEffect(() => {
    onCompleteRef.current = onComplete
  }, [onComplete])

  // Master count value (0 -> 100) drives the counter and progress bar.
  const progress = useMotionValue(0)
  const barProgress = useTransform(progress, [0, 100], [0, 1])

  // Master exit value (0 -> 1) guarantees exact lockstep interpolation for y and opacity.
  const exitProgress = useMotionValue(0)
  const percentY = useTransform(exitProgress, [0, 1], [0, -120])
  const textY = useTransform(exitProgress, [0, 1], [0, 120])
  const contentOpacity = useTransform(exitProgress, [0, 1], [1, 0])
  const lineScaleX = useTransform(exitProgress, [0, 1], [1, 0])

  const restart = useCallback(() => {
    progress.set(0)
    exitProgress.set(0)
    if (numberRef.current) numberRef.current.textContent = '0'
    setMounted(true)
    setRunId((id) => id + 1)
  }, [exitProgress, progress])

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

  // Single timeline: count 0 -> 100, hold briefly, then drive exitProgress 0 -> 1.
  useEffect(() => {
    if (!mounted) return undefined

    let cancelled = false
    let holdTimer = 0
    let exitControls = null

    progress.set(0)
    exitProgress.set(0)
    if (numberRef.current) numberRef.current.textContent = '0'

    const countControls = animate(progress, 100, {
      duration: COUNT_DURATION,
      ease: COUNT_EASE,
      onUpdate: (latest) => {
        if (numberRef.current) {
          numberRef.current.textContent = String(Math.min(100, Math.max(0, Math.round(latest))))
        }
      },
      onComplete: () => {
        if (numberRef.current) numberRef.current.textContent = '100'
        holdTimer = window.setTimeout(() => {
          if (cancelled) return
          exitControls = animate(exitProgress, 1, {
            duration: EXIT_DURATION,
            ease: EXIT_EASE,
            onComplete: () => {
              if (!cancelled) {
                setMounted(false)
                onCompleteRef.current?.()
              }
            },
          })
        }, HOLD_DURATION * 1000)
      },
    })

    return () => {
      cancelled = true
      countControls.stop()
      if (exitControls) exitControls.stop()
      window.clearTimeout(holdTimer)
    }
  }, [exitProgress, mounted, progress, runId])

  // Prevent background scrolling while the preloader covers the viewport.
  useEffect(() => {
    if (!mounted) return undefined
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [mounted])

  if (!mounted) return null

  return (
    <div
      role="status"
      aria-live="off"
      aria-label="Loading Muhammad Hashir portfolio"
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-bg px-6 select-none"
    >
      <span className="sr-only">Loading Muhammad Hashir portfolio</span>

      <div className="flex w-full max-w-md flex-col items-center">
        <motion.div
          aria-hidden="true"
          style={{ y: percentY, opacity: contentOpacity }}
          className="inline-flex items-baseline justify-center pl-4 will-change-transform sm:pl-7"
        >
          <span
            ref={numberRef}
            className="font-display text-[clamp(5.25rem,18vw,10.5rem)] font-extrabold leading-none tracking-tight tabular-nums text-fg"
          >
            0
          </span>
          <span className="ml-2 font-display text-[clamp(2rem,6vw,3.5rem)] font-light leading-none text-accent sm:ml-3">
            %
          </span>
        </motion.div>

        <motion.div
          aria-hidden="true"
          style={{ scaleX: lineScaleX, opacity: contentOpacity }}
          className="mt-5 h-[2px] w-[min(22rem,78vw)] origin-center overflow-hidden rounded-full bg-line/10 will-change-transform sm:mt-6"
        >
          <motion.div
            className="h-full w-full origin-left bg-accent will-change-transform"
            style={{ scaleX: barProgress }}
          />
        </motion.div>

        <motion.div
          style={{ y: textY, opacity: contentOpacity }}
          className="flex flex-col items-center will-change-transform"
        >
          <p className="mt-6 text-center font-sans text-[10px] font-semibold uppercase tracking-[0.26em] text-fg sm:mt-7 sm:text-[11px] sm:tracking-[0.32em]">
            CRAFTING DIGITAL EXPERIENCES
          </p>

          <p className="mt-3 text-center font-sans text-[10px] font-medium tracking-[0.16em] text-accent/80 sm:mt-3.5 sm:text-[11px] sm:tracking-[0.2em]">
            Muhammad Hashir © 2026
          </p>
        </motion.div>
      </div>
    </div>
  )
}
