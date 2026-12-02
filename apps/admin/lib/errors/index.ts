/**
 * Small, shared error utilities.
 *
 * `AppError` carries a structured message and optional status code so UI can
 * render the right state (retry, unauthorized, not found, generic). Server
 * actions and route handlers can throw it; boundary components can read it.
 */

export class AppError extends Error {
  readonly status: number
  readonly code?: string

  constructor(message: string, { status = 500, code }: { status?: number; code?: string } = {}) {
    super(message)
    this.name = 'AppError'
    this.status = status
    this.code = code
  }
}

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError
}

export function serverError(message: string, status = 500): AppError {
  return new AppError(message, { status })
}
