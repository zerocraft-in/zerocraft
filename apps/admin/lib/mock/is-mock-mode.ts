/**
 * Determines whether the app should run in local mock mode.
 *
 * Mock mode requires BOTH:
 *   - NODE_ENV === "development"
 *   - process.env.ZEROCRAFT_LOCAL_MOCK_MODE === "true"
 *
 * This double-check prevents mock mode from being accidentally activated
 * in production or any non-development environment. ZEROCRAFT_LOCAL_MOCK_MODE
 * is deliberately NOT a NEXT_PUBLIC_ variable so it never leaks to the client.
 */
export function isMockMode(): boolean {
  return (
    process.env.NODE_ENV === 'development' &&
    process.env.ZEROCRAFT_LOCAL_MOCK_MODE === 'true'
  )
}
