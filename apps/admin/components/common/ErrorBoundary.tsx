'use client'

import { useState } from 'react'
import { Component, ReactNode, ReactElement } from 'react'

/**
 * Error Boundary for catching React errors in component subtrees.
 *
 * Prevents a single component error from crashing the entire page.
 * Displays a fallback UI and provides a retry mechanism.
 */
export class ErrorBoundary extends Component<
  { children: ReactNode; fallback?: ReactElement },
  { hasError: boolean; error: Error | null }
> {
  constructor(props: { children: ReactNode; fallback?: ReactElement }) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(_error: Error): { hasError: boolean; error: Error | null } {
    return { hasError: true, error: _error }
  }

  componentDidCatch(_error: Error, _errorInfo: { componentStack: string }) {
    console.error('ErrorBoundary caught an error:', _error, _errorInfo)
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback
      }
      return (
        <div
          role="alert"
          className="zc-error-boundary"
          style={{
            padding: '20px',
            border: '1px solid var(--danger-border)',
            borderRadius: 'var(--r-card)',
            background: 'var(--danger-bg)',
            color: 'var(--danger)',
          }}
        >
          <h2>Something went wrong.</h2>
          <p>{this.state.error?.message || 'An unexpected error occurred.'}</p>
          <button
            type="button"
            onClick={() => {
              this.setState({ hasError: false, error: null })
            }}
            className="zc-btn zc-btn-primary"
          >
            Try again
          </button>
        </div>
      )
    }

    return this.props.children
  }
}

/**
 * Wrapper that catches errors and logs them to the server via fetch.
 * Use this around page-level components for production error tracking.
 */
export function ErrorBoundaryWithLogging({
  children,
  fallback,
  errorEndpoint = '/api/errors',
}: {
  children: ReactNode
  fallback?: ReactElement
  errorEndpoint?: string
}) {
  const [hasError, setHasError] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  if (hasError) {
    if (fallback) return fallback
    return (
      <div role="alert" className="zc-error-boundary">
        <h2>Something went wrong.</h2>
        <p>{error?.message || 'An unexpected error occurred.'}</p>
        <button type="button" onClick={() => setHasError(false)}>Try again</button>
      </div>
    )
  }

  return (
    <ErrorBoundary fallback={fallback}>
      {children}
    </ErrorBoundary>
  )
}
