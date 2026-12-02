'use client'

import { useEffect } from 'react'
import { animate } from 'framer-motion'

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'
const COARSE_POINTER = '(pointer: coarse)'

/** Wheel distance multiplier — the spring settles quickly. */
const WHEEL_SPEED = 1.2

/**
 * Eased wheel scrolling for one scroll container.
 *
 * Touch, keyboard, scrollbars and anchors keep their native behaviour — only
 * wheel input is eased. Every target is clamped to the live scroll range, so
 * the animation can never overshoot the content or loop.
 *
 * Defensive against page refresh: attaches on the next frame so the DOM has
 * settled, recomputes the scroll range on every wheel event (content height
 * can change asynchronously), and never preventDefault() on an empty scroller.
 */
export function useSmoothScroll(selector: string) {
  useEffect(() => {
    const element = document.querySelector<HTMLElement>(selector)
    if (!element) return
    if (window.matchMedia(REDUCED_MOTION).matches) return
    if (window.matchMedia(COARSE_POINTER).matches) return

    let controls: ReturnType<typeof animate> | null = null
    let target = element.scrollTop

    const maxScroll = () => Math.max(0, element.scrollHeight - element.clientHeight)

    const stop = () => {
      controls?.stop()
      controls = null
    }

    /** Let a nested scroller or a fixed dialog consume its own wheel. */
    const isOwnedByNestedSurface = (event: WheelEvent) => {
      const origin = event.target
      if (origin instanceof Element && origin.closest('.zc-layout-modal-backdrop')) return true

      let node = origin
      while (node instanceof HTMLElement && node !== element) {
        const overflowY = getComputedStyle(node).overflowY
        if (/(auto|scroll)/.test(overflowY) && node.scrollHeight > node.clientHeight) {
          const atTop = node.scrollTop <= 0 && event.deltaY < 0
          const atBottom =
            node.scrollTop + node.clientHeight >= node.scrollHeight - 1 && event.deltaY > 0
          if (!atTop && !atBottom) return true
        }
        node = node.parentElement
      }

      return false
    }

    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey) return
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return
      if (isOwnedByNestedSurface(event)) return

      const max = maxScroll()
      if (max <= 0) return

      event.preventDefault()

      const from = controls ? element.scrollTop : target
      target = Math.min(max, Math.max(0, from + event.deltaY * WHEEL_SPEED))

      stop()
      controls = animate(element.scrollTop, target, {
        type: 'spring',
        stiffness: 560,
        damping: 44,
        mass: 0.6,
        restDelta: 0.4,
        onUpdate: (value) => {
          element.scrollTop = value
        },
        onComplete: () => {
          controls = null
          target = element.scrollTop
        },
      })
    }

    // Keep the target honest when the user scrolls another way.
    const onScroll = () => {
      if (!controls) target = element.scrollTop
    }

    const onResize = () => {
      if (!controls) target = Math.min(target, maxScroll())
    }

    // Defer attachment until after paint so dimensions are settled on refresh.
    const frame = window.requestAnimationFrame(() => {
      if (!element.isConnected) return
      element.addEventListener('wheel', onWheel, { passive: false })
      element.addEventListener('scroll', onScroll, { passive: true })
      window.addEventListener('resize', onResize, { passive: true })
    })

    return () => {
      window.cancelAnimationFrame(frame)
      element.removeEventListener('wheel', onWheel)
      element.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
      stop()
    }
  }, [selector])
}
