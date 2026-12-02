'use client'
import { createContext, useContext } from 'react'

/**
 * Where the global workspace switcher should send the user.
 *
 * Inside a workspace it points at that workspace's home. Inside Settings it
 * points at the workspace's settings so switching does not lose your place.
 */
export type WorkspaceSwitchTargets = { studio: string; store: string }

const WorkspaceSwitchContext = createContext<WorkspaceSwitchTargets>({
  studio: '/studio/dashboard',
  store: '/store/dashboard',
})

export function WorkspaceSwitchProvider({
  targets,
  children,
}: {
  targets: WorkspaceSwitchTargets
  children: React.ReactNode
}) {
  return (
    <WorkspaceSwitchContext.Provider value={targets}>{children}</WorkspaceSwitchContext.Provider>
  )
}

export function useWorkspaceSwitchTargets() {
  return useContext(WorkspaceSwitchContext)
}
