/**
 * Workspace identity.
 *
 * `studio` and `store` are the two halves of Zerocraft. Each carries one
 * accent colour so you always know which half you're in — everything else
 * in the UI stays neutral.
 *
 * Safe to import from Server Components (no icon imports here).
 */
export type WorkspaceKey = 'studio' | 'store'

export const workspaceLabels: Record<WorkspaceKey, string> = {
  studio: 'Studio',
  store: 'Store',
}

export const workspaceAccent: Record<
  WorkspaceKey,
  { tint: string; text: string; solid: string; ring: string }
> = {
  studio: {
    tint: 'bg-studio-500/10',
    text: 'text-studio-600',
    solid: 'bg-studio-500',
    ring: 'ring-studio-500/25',
  },
  store: {
    tint: 'bg-store-500/10',
    text: 'text-store-600',
    solid: 'bg-store-500',
    ring: 'ring-store-500/25',
  },
}
