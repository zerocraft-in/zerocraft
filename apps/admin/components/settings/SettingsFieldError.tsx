'use client'

import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import type { ReactNode } from 'react'

/**
 * A field-level error message shown under an invalid input.
 *
 * Slides in/out with height + opacity (200ms), respects reduced motion,
 * and is announced via role="alert". Linked to its field with id so it can
 * be referenced by aria-describedby.
 */
export function SettingsFieldError({
  id,
  children,
}: {
  id: string
  children: ReactNode
}) {
  const reduce = useReducedMotion()

  return (
    <AnimatePresence initial={false}>
      {children ? (
        <motion.p
          id={id}
          role="alert"
          className="zc-settings-field__error"
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          transition={{
            duration: 0.2,
            ease: reduce ? undefined : [0.2, 0.8, 0.2, 1],
          }}
        >
          {children}
        </motion.p>
      ) : null}
    </AnimatePresence>
  )
}
