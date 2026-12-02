import { useCallback } from 'react'

/**
 * A thin confirmation hook.
 *
 * `confirm(message)` shows a native confirmation dialog and resolves to
 * `true` only when the user confirms. Use it for destructive actions instead
 * of scattering `window.confirm` calls through components.
 */
export function useConfirm() {
  const confirm = useCallback(
    (message: string): Promise<boolean> =>
      Promise.resolve(window.confirm(message)),
    []
  )
  return { confirm }
}
