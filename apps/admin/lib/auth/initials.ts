/**
 * Two initials for an avatar.
 *
 * Prefers the display name; falls back to the email's local part so an
 * avatar is never blank.
 */
export function getInitials(
  fullName: string | null | undefined,
  email: string | null | undefined
) {
  if (fullName?.trim()) {
    const initials = fullName
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join('')

    if (initials) return initials.toUpperCase()
  }

  const localPart = (email?.trim() || '?').split('@')[0] ?? '?'
  return localPart.slice(0, 2).toUpperCase()
}
