'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { animate, motion, useReducedMotion, type Variants } from 'framer-motion'


export type Stat = {
  label: string
  value: number
  format: 'currency' | 'number'
  /** Small line under the value. */
  hint?: string
  /** Shows an amber dot beside the hint. */
  warn?: boolean
  /** Pass an element (e.g. <Money size={16} />), not a component. */
  icon: ReactNode
}

const EASE = [0.22, 1, 0.36, 1] as const

const container: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07 } },
}

const card: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } },
}

function Value({ value, format }: Pick<Stat, 'value' | 'format'>) {
  const reduce = useReducedMotion()
  const [display, setDisplay] = useState(0)

  useEffect(() => {
    if (reduce) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setDisplay(value)
      return
    }
    const controls = animate(0, value, {
      duration: 0.9,
      delay: 0.25,
      ease: EASE,
      onUpdate: (v) => {
        setDisplay(Math.round(v))
      },
      onComplete: () => {
        setDisplay(value)
      },
    })
    return () => controls.stop()
  }, [value, reduce])

  const text = display.toLocaleString('en-IN', { maximumFractionDigits: 2 })
  return <>{format === 'currency' ? `₹${text}` : text}</>
}

export function StatCards({ stats }: { stats: Stat[] }) {
  return (
    <motion.div className="zc-stats" variants={container} initial="hidden" animate="show">
      {stats.map((stat) => (
        <motion.div
          key={stat.label}
          className="zc-stat"
          variants={card}
          whileHover={{ y: -2, transition: { duration: 0.2 } }}
        >
          <div className="zc-stat__head">
            <p className="zc-stat__label">{stat.label}</p>
            <span className="zc-stat__icon">{stat.icon}</span>
          </div>

          <p className="zc-stat__value">
            <Value value={stat.value} format={stat.format} />
          </p>

          {stat.hint && (
            <p className="zc-stat__hint">
              {stat.warn && <span className="zc-stat__dot" aria-hidden="true" />}
              {stat.hint}
            </p>
          )}
        </motion.div>
      ))}
    </motion.div>
  )
}