'use client'

import { useLayoutEffect } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

/**
 * Scroll reveal for the settings canvas.
 *
 * Sections rise into place as they enter the viewport. Everything is scoped to
 * the settings scroller and reverted on unmount, so route changes never leave
 * stale triggers behind.
 *
 * Defensive against page refresh: defers measurement until the scroller has
 * settled dimensions, invalidates triggers on refresh, and kills everything on
 * unmount so route changes never loop or overflow.
 */
export function SettingsMotion() {
  useLayoutEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const scroller = document.querySelector<HTMLElement>(
      '.app[data-sidebar] .zc-workspace-frame__main'
    )
    const scope = document.querySelector<HTMLElement>(
      '.app[data-sidebar] .zc-workspace-frame__content'
    )
    if (!scroller || !scope) return

    gsap.registerPlugin(ScrollTrigger)

    const context = gsap.context(() => {
      const reveals = gsap.utils.toArray<HTMLElement>(
        '.zc-settings-page-header, .zc-settings-section',
        scope
      )

      reveals.forEach((element) => {
        gsap.from(element, {
          y: 18,
          opacity: 0,
          duration: 0.55,
          ease: 'power3.out',
          // Drop the inline transform once settled: a transformed ancestor
          // would otherwise become the containing block for fixed modals.
          onComplete: () => {
            element.style.transform = ''
          },
          scrollTrigger: {
            trigger: element,
            scroller,
            start: 'top 92%',
            once: true,
            invalidateOnRefresh: true,
          },
        })
      })
    }, scope)

    // Wait for the page-transition wrapper and any async content to settle,
    // then measure. On refresh this prevents triggers from firing at the
    // wrong scroll position or pushing content past its bounds.
    const refresh = window.setTimeout(() => ScrollTrigger.refresh(), 400)

    return () => {
      window.clearTimeout(refresh)
      context.revert()
    }
  }, [])

  return null
}
