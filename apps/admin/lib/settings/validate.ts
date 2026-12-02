/**
 * Small, dependency-free form validators.
 *
 * Every value that reaches the database passes through one of these, so a
 * malformed payload can never be persisted.
 *
 * The results are discriminated unions keyed on `status` (not a boolean) so
 * they narrow correctly with this project's compiler settings.
 */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const URL_RE = /^https?:\/\/[^\s]+$/i
const HEX_COLOR_RE = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i

export type FieldResult =
  | { status: 'ok'; value: string }
  | { status: 'error'; error: string }

export type NumberResult =
  | { status: 'ok'; value: number }
  | { status: 'error'; error: string }

export type EnumResult<T extends string> =
  | { status: 'ok'; value: T }
  | { status: 'error'; error: string }

export type CollectResult<T> =
  | { status: 'ok'; values: T }
  | { status: 'error'; fieldErrors: Record<string, string> }

type StringOptions = {
  label: string
  required?: boolean
  max?: number
  min?: number
  email?: boolean
  url?: boolean
}

export function readString(
  formData: FormData,
  key: string,
  options: StringOptions
): FieldResult {
  const raw = formData.get(key)
  const value = typeof raw === 'string' ? raw.trim() : ''

  if (!value) {
    if (options.required) {
      return { status: 'error', error: `${options.label} is required.` }
    }
    return { status: 'ok', value: '' }
  }

  if (options.max && value.length > options.max) {
    return { status: 'error', error: `${options.label} must be ${options.max} characters or fewer.` }
  }

  if (options.min && value.length < options.min) {
    return { status: 'error', error: `${options.label} must be at least ${options.min} characters.` }
  }

  if (options.email && !EMAIL_RE.test(value)) {
    return { status: 'error', error: `${options.label} must be a valid email address.` }
  }

  if (options.url && !URL_RE.test(value)) {
    return { status: 'error', error: `${options.label} must be a valid http(s) URL.` }
  }

  return { status: 'ok', value }
}

export function readBool(formData: FormData, key: string): boolean {
  const value = formData.get(key)
  return value === 'on' || value === 'true' || value === '1'
}

export function readNumber(
  formData: FormData,
  key: string,
  options: { label: string; min?: number; max?: number; integer?: boolean }
): NumberResult {
  const raw = formData.get(key)
  const value = Number(typeof raw === 'string' ? raw.trim() : '')

  if (!Number.isFinite(value)) {
    return { status: 'error', error: `${options.label} must be a number.` }
  }

  if (options.integer && !Number.isInteger(value)) {
    return { status: 'error', error: `${options.label} must be a whole number.` }
  }

  if (options.min !== undefined && value < options.min) {
    return { status: 'error', error: `${options.label} must be at least ${options.min}.` }
  }

  if (options.max !== undefined && value > options.max) {
    return { status: 'error', error: `${options.label} must be at most ${options.max}.` }
  }

  return { status: 'ok', value }
}

export function readEnum<T extends string>(
  formData: FormData,
  key: string,
  allowed: readonly T[],
  label: string
): EnumResult<T> {
  const raw = formData.get(key)
  const value = typeof raw === 'string' ? raw.trim() : ''

  if (!allowed.includes(value as T)) {
    return { status: 'error', error: `${label} must be one of: ${allowed.join(', ')}.` }
  }

  return { status: 'ok', value: value as T }
}

export function readHexColor(
  formData: FormData,
  key: string,
  label: string
): FieldResult {
  const result = readString(formData, key, { label, required: true, max: 7 })

  if (result.status === 'error') return result
  if (!HEX_COLOR_RE.test(result.value)) {
    return { status: 'error', error: `${label} must be a hex colour such as #5B4BE0.` }
  }

  return result
}

/** Collapses field results into one error map plus the collected values. */
export function collect<T extends Record<string, unknown>>(
  results: Record<string, { status: 'ok'; value: unknown } | { status: 'error'; error: string }>
): CollectResult<T> {
  const values: Record<string, unknown> = {}
  const fieldErrors: Record<string, string> = {}

  for (const [key, result] of Object.entries(results)) {
    if (result.status === 'error') {
      fieldErrors[key] = result.error
    } else {
      values[key] = result.value
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { status: 'error', fieldErrors }
  }

  return { status: 'ok', values: values as T }
}
