import { useCallback, useRef, useEffect } from 'react'

/**
 * Returns a debounced version of `callback` and a `cancel` / `flush` helper.
 *
 * The callback ref is kept current so the debounced function never captures a
 * stale closure, and the timer is cleaned up on unmount.
 */
export function useDebounce<T extends (...args: any[]) => void>(
  callback: T,
  delayMs: number
): { debounced: T; cancel: () => void; flush: () => void } {
  const ref = useRef<ReturnType<typeof setTimeout> | null>(null)
  const callbackRef = useRef(callback)

  useEffect(() => {
    callbackRef.current = callback
  }, [callback])

  const cancel = useCallback(() => {
    if (ref.current !== null) {
      clearTimeout(ref.current)
      ref.current = null
    }
  }, [])

  const flush = useCallback(() => {
    if (ref.current !== null) {
      clearTimeout(ref.current)
      ref.current = null
    }
    callbackRef.current(...(arguments as any))
  }, [])

  const debounced = useCallback(
    // eslint-disable-next-line react-hooks/use-memo
    ((...args: any[]) => {
      cancel()
      ref.current = setTimeout(() => {
        ref.current = null
        callbackRef.current(...args)
      }, delayMs)
    }) as T,
    [cancel, delayMs]
  )

  useEffect(() => () => cancel(), [cancel])

  return { debounced, cancel, flush }
}
