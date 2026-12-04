import { afterEach, describe, expect, it } from 'vitest'
import { isMockMode } from '@/lib/mock/is-mock-mode'
import { getMockSession } from '@/lib/mock/session'
import { mockSignInWithEmail, mockVerifyOtp } from '@/lib/mock/auth-actions'
import { MOCK_USER } from '@/lib/mock/fixtures'

/**
 * Tests for the local mock mode authorization gate.
 *
 * These tests verify that mock mode:
 *   1. Activates only when both NODE_ENV=development AND
 *      ZEROCRAFT_LOCAL_MOCK_MODE=true are set
 *   2. Is rejected when either condition is missing
 *   3. Returns a mock session without Supabase calls
 *   4. Returns deterministic mock auth results
 */

function setEnv(key: string, value: string | undefined): void {
  if (value === undefined) {
    delete process.env[key]
  } else {
    ;(process.env as Record<string, string>)[key] = value
  }
}

describe('isMockMode', () => {
  const originalNodeEnv = process.env.NODE_ENV
  const originalMockMode = process.env.ZEROCRAFT_LOCAL_MOCK_MODE

  afterEach(() => {
    setEnv('NODE_ENV', originalNodeEnv)
    setEnv('ZEROCRAFT_LOCAL_MOCK_MODE', originalMockMode)
  })

  it('returns false when NODE_ENV is not development', () => {
    setEnv('NODE_ENV', 'production')
    setEnv('ZEROCRAFT_LOCAL_MOCK_MODE', 'true')
    expect(isMockMode()).toBe(false)
  })

  it('returns false when ZEROCRAFT_LOCAL_MOCK_MODE is not true', () => {
    setEnv('NODE_ENV', 'development')
    setEnv('ZEROCRAFT_LOCAL_MOCK_MODE', 'false')
    expect(isMockMode()).toBe(false)
  })

  it('returns false when ZEROCRAFT_LOCAL_MOCK_MODE is unset', () => {
    setEnv('NODE_ENV', 'development')
    setEnv('ZEROCRAFT_LOCAL_MOCK_MODE', undefined)
    expect(isMockMode()).toBe(false)
  })

  it('returns true when both conditions are met', () => {
    setEnv('NODE_ENV', 'development')
    setEnv('ZEROCRAFT_LOCAL_MOCK_MODE', 'true')
    expect(isMockMode()).toBe(true)
  })

  it('returns false when NODE_ENV is test', () => {
    setEnv('NODE_ENV', 'test')
    setEnv('ZEROCRAFT_LOCAL_MOCK_MODE', 'true')
    expect(isMockMode()).toBe(false)
  })
})

describe('getMockSession', () => {
  it('returns a session without contacting Supabase', () => {
    const session = getMockSession()
    expect(session.user.id).toBe('mock-user-001')
    expect(session.user.email).toBe('mock-user@localhost.example.com')
    expect(session.user.role).toBe('owner')
    expect(session.access_token).toBe('mock-local-access-token-do-not-use-in-production')
  })

  it('returns a fresh copy each call', () => {
    const s1 = getMockSession()
    const s2 = getMockSession()
    expect(s1).not.toBe(s2)
    expect(s1.user).not.toBe(s2.user)
  })
})

describe('mockSignInWithEmail', () => {
  const originalNodeEnv = process.env.NODE_ENV
  const originalMockMode = process.env.ZEROCRAFT_LOCAL_MOCK_MODE

  afterEach(() => {
    setEnv('NODE_ENV', originalNodeEnv)
    setEnv('ZEROCRAFT_LOCAL_MOCK_MODE', originalMockMode)
  })

  it('returns magic_link for valid email in mock mode', () => {
    setEnv('NODE_ENV', 'development')
    setEnv('ZEROCRAFT_LOCAL_MOCK_MODE', 'true')

    const result = mockSignInWithEmail('user@example.com')
    expect(result.type).toBe('magic_link')
    expect(result.error).toBeUndefined()
  })

  it('returns error for invalid email in mock mode', () => {
    setEnv('NODE_ENV', 'development')
    setEnv('ZEROCRAFT_LOCAL_MOCK_MODE', 'true')

    const result = mockSignInWithEmail('not-an-email')
    expect(result.type).toBe('error')
    expect(result.error).toBe('Enter a valid email address.')
  })

  it('returns error for empty email in mock mode', () => {
    setEnv('NODE_ENV', 'development')
    setEnv('ZEROCRAFT_LOCAL_MOCK_MODE', 'true')

    const result = mockSignInWithEmail('')
    expect(result.type).toBe('error')
  })
})

describe('mockVerifyOtp', () => {
  const originalNodeEnv = process.env.NODE_ENV
  const originalMockMode = process.env.ZEROCRAFT_LOCAL_MOCK_MODE

  afterEach(() => {
    setEnv('NODE_ENV', originalNodeEnv)
    setEnv('ZEROCRAFT_LOCAL_MOCK_MODE', originalMockMode)
  })

  it('returns mock user for valid 6-digit code in mock mode', () => {
    setEnv('NODE_ENV', 'development')
    setEnv('ZEROCRAFT_LOCAL_MOCK_MODE', 'true')

    const result = mockVerifyOtp('user@example.com', '123456')
    expect(result.error).toBeUndefined()
    expect(result.user).toBeDefined()
    expect((result.user as { email: string }).email).toBe('mock-user@localhost.example.com')
  })

  it('returns error for invalid email in mock mode', () => {
    setEnv('NODE_ENV', 'development')
    setEnv('ZEROCRAFT_LOCAL_MOCK_MODE', 'true')

    const result = mockVerifyOtp('not-an-email', '123456')
    expect(result.user).toBeNull()
    expect(result.error).toBe('Enter a valid email address.')
  })

  it('returns error for wrong-length code in mock mode', () => {
    setEnv('NODE_ENV', 'development')
    setEnv('ZEROCRAFT_LOCAL_MOCK_MODE', 'true')

    const result = mockVerifyOtp('user@example.com', '12345')
    expect(result.user).toBeNull()
    expect(result.error).toBe('Enter the full 6-digit code.')
  })

  it('returns error for non-numeric code in mock mode', () => {
    setEnv('NODE_ENV', 'development')
    setEnv('ZEROCRAFT_LOCAL_MOCK_MODE', 'true')

    const result = mockVerifyOtp('user@example.com', 'abcdef')
    expect(result.user).toBeNull()
    expect(result.error).toBe('Enter the full 6-digit code.')
  })
})

describe('MOCK_USER fixture', () => {
  it('has expected fields', () => {
    expect(MOCK_USER.id).toBe('mock-user-001')
    expect(MOCK_USER.email).toBe('mock-user@localhost.example.com')
    expect(MOCK_USER.role).toBe('owner')
    expect(MOCK_USER.created_at).toBe('2026-01-01T00:00:00Z')
  })
})
