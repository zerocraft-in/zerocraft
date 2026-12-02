/**
 * Turns a raw user-agent string into something a person can recognise.
 *
 * Supabase stores the browser's user-agent verbatim, so this only has to
 * cover the common cases well enough to tell two devices apart.
 */
export type DeviceDescription = {
  browser: string
  platform: string
  kind: 'desktop' | 'mobile' | 'unknown'
}

const BROWSERS: { label: string; test: RegExp }[] = [
  { label: 'Edge', test: /Edg\//i },
  { label: 'Opera', test: /OPR\/|Opera/i },
  { label: 'Chrome', test: /Chrome\//i },
  { label: 'Firefox', test: /Firefox\//i },
  { label: 'Safari', test: /Safari\//i },
  { label: 'Internet Explorer', test: /MSIE|Trident/i },
]

const PLATFORMS: { label: string; test: RegExp; kind: DeviceDescription['kind'] }[] = [
  { label: 'iPhone', test: /iPhone/i, kind: 'mobile' },
  { label: 'iPad', test: /iPad/i, kind: 'mobile' },
  { label: 'Android', test: /Android/i, kind: 'mobile' },
  { label: 'Windows', test: /Windows/i, kind: 'desktop' },
  { label: 'macOS', test: /Mac OS X|Macintosh/i, kind: 'desktop' },
  { label: 'Linux', test: /Linux/i, kind: 'desktop' },
  { label: 'ChromeOS', test: /CrOS/i, kind: 'desktop' },
]

export function describeUserAgent(userAgent: string | null | undefined): DeviceDescription {
  const value = (userAgent ?? '').trim()

  if (!value) {
    return { browser: 'Unknown browser', platform: 'Unknown device', kind: 'unknown' }
  }

  const browser = BROWSERS.find((candidate) => candidate.test.test(value))?.label ?? 'Unknown browser'

  const platform = PLATFORMS.find((candidate) => candidate.test.test(value))

  if (!platform) {
    return { browser, platform: 'Unknown device', kind: 'unknown' }
  }

  return { browser, platform: platform.label, kind: platform.kind }
}
