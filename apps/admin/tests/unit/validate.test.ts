import { describe, it, expect } from 'vitest'
import {
  readString,
  readBool,
  readNumber,
  readEnum,
  readHexColor,
  collect,
  type FieldResult,
  type NumberResult,
  type EnumResult,
  type CollectResult,
} from '@/lib/settings/validate'

describe('readString', () => {
  const formData = new FormData()

  it('returns ok for a valid string', () => {
    formData.set('name', '  Zerocraft  ')
    const result = readString(formData, 'name', { label: 'Name', required: true, max: 80 })
    expect(result.status).toBe('ok')
    if (result.status === 'ok') expect(result.value).toBe('Zerocraft')
  })

  it('returns error for required empty string', () => {
    formData.set('name', '')
    const result = readString(formData, 'name', { label: 'Name', required: true, max: 80 })
    expect(result.status).toBe('error')
    if (result.status === 'error') expect(result.error).toContain('is required')
  })

  it('returns error for exceeding max length', () => {
    formData.set('name', 'a'.repeat(81))
    const result = readString(formData, 'name', { label: 'Name', required: true, max: 80 })
    expect(result.status).toBe('error')
    if (result.status === 'error') expect(result.error).toContain('80 characters')
  })

  it('validates email format', () => {
    formData.set('email', 'not-an-email')
    const result = readString(formData, 'email', { label: 'Email', email: true })
    expect(result.status).toBe('error')
    if (result.status === 'error') expect(result.error).toContain('valid email address')
  })

  it('validates URL format', () => {
    formData.set('website', 'not-a-url')
    const result = readString(formData, 'website', { label: 'Website', url: true })
    expect(result.status).toBe('error')
    if (result.status === 'error') expect(result.error).toContain('valid http(s) URL')
  })

  it('accepts optional empty string', () => {
    formData.set('tagline', '')
    const result = readString(formData, 'tagline', { label: 'Tagline', max: 120 })
    expect(result.status).toBe('ok')
    if (result.status === 'ok') expect(result.value).toBe('')
  })
})

describe('readBool', () => {
  const formData = new FormData()

  it('returns true for on/true/1', () => {
    for (const val of ['on', 'true', '1']) {
      formData.set('flag', val)
      expect(readBool(formData, 'flag')).toBe(true)
    }
  })

  it('returns false for other values', () => {
    formData.set('flag', 'off')
    expect(readBool(formData, 'flag')).toBe(false)
  })
})

describe('readNumber', () => {
  const formData = new FormData()

  it('returns ok for a valid number', () => {
    formData.set('threshold', '42')
    const result = readNumber(formData, 'threshold', { label: 'Threshold', min: 0, max: 100 })
    expect(result.status).toBe('ok')
    if (result.status === 'ok') expect(result.value).toBe(42)
  })

  it('returns error for non-numeric', () => {
    formData.set('threshold', 'abc')
    const result = readNumber(formData, 'threshold', { label: 'Threshold' })
    expect(result.status).toBe('error')
  })

  it('returns error for below min', () => {
    formData.set('threshold', '-1')
    const result = readNumber(formData, 'threshold', { label: 'Threshold', min: 0 })
    expect(result.status).toBe('error')
  })

  it('returns error for above max', () => {
    formData.set('threshold', '200')
    const result = readNumber(formData, 'threshold', { label: 'Threshold', max: 100 })
    expect(result.status).toBe('error')
  })

  it('requires integer when specified', () => {
    formData.set('threshold', '3.5')
    const result = readNumber(formData, 'threshold', { label: 'Threshold', integer: true })
    expect(result.status).toBe('error')
  })
})

describe('readEnum', () => {
  const formData = new FormData()
  const allowed = ['draft', 'published', 'archived'] as const

  it('returns ok for a valid enum value', () => {
    formData.set('status', 'published')
    const result = readEnum(formData, 'status', allowed, 'Status')
    expect(result.status).toBe('ok')
    if (result.status === 'ok') expect(result.value).toBe('published')
  })

  it('returns error for invalid enum value', () => {
    formData.set('status', 'deleted')
    const result = readEnum(formData, 'status', allowed, 'Status')
    expect(result.status).toBe('error')
  })
})

describe('readHexColor', () => {
  const formData = new FormData()

  it('accepts valid hex colors', () => {
    for (const val of ['#5B4BE0', '#fff', '#000000']) {
      formData.set('color', val)
      const result = readHexColor(formData, 'color', 'Color')
      expect(result.status).toBe('ok')
    }
  })

  it('rejects invalid hex colors', () => {
    formData.set('color', 'not-a-color')
    const result = readHexColor(formData, 'color', 'Color')
    expect(result.status).toBe('error')
  })
})

describe('collect', () => {
  it('returns ok when all results are ok', () => {
    const results = {
      a: { status: 'ok' as const, value: 'hello' },
      b: { status: 'ok' as const, value: 42 },
    }
    const result = collect(results)
    expect(result.status).toBe('ok')
    if (result.status === 'ok') {
      expect(result.values).toEqual({ a: 'hello', b: 42 })
    }
  })

  it('returns error with fieldErrors when any result errors', () => {
    const results = {
      a: { status: 'ok' as const, value: 'hello' },
      b: { status: 'error' as const, error: 'Invalid value' },
    }
    const result = collect(results)
    expect(result.status).toBe('error')
    if (result.status === 'error') {
      expect(result.fieldErrors).toEqual({ b: 'Invalid value' })
    }
  })
})
