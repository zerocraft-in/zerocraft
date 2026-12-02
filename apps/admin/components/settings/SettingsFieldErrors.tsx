'use client'
import { createContext, useContext, type ReactNode } from 'react'

/**
 * Field-level validation messages coming from the last server action.
 *
 * `SettingsForm` publishes them; `SettingsField` reads the entry for its own
 * field name so a rejected value is highlighted where it was typed.
 */
const SettingsFieldErrorsContext = createContext<Record<string, string>>({})

export function SettingsFieldErrorsProvider({
  errors,
  children,
}: {
  errors: Record<string, string>
  children: ReactNode
}) {
  return (
    <SettingsFieldErrorsContext.Provider value={errors}>
      {children}
    </SettingsFieldErrorsContext.Provider>
  )
}

export function useFieldError(name: string): string | undefined {
  return useContext(SettingsFieldErrorsContext)[name]
}
