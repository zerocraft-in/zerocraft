/** The option lists shared by the settings forms and their server actions. */

export const CURRENCIES = [
  { value: 'INR', label: 'INR — Indian rupee' },
  { value: 'USD', label: 'USD — US dollar' },
  { value: 'EUR', label: 'EUR — Euro' },
  { value: 'GBP', label: 'GBP — Pound sterling' },
  { value: 'AUD', label: 'AUD — Australian dollar' },
  { value: 'CAD', label: 'CAD — Canadian dollar' },
  { value: 'SGD', label: 'SGD — Singapore dollar' },
  { value: 'AED', label: 'AED — UAE dirham' },
  { value: 'JPY', label: 'JPY — Japanese yen' },
  { value: 'CHF', label: 'CHF — Swiss franc' },
  { value: 'ZAR', label: 'ZAR — South African rand' },
  { value: 'NZD', label: 'NZD — New Zealand dollar' },
] as const

export const TIMEZONES = [
  { value: 'Asia/Kolkata', label: 'Asia/Kolkata — India' },
  { value: 'Asia/Dubai', label: 'Asia/Dubai — UAE' },
  { value: 'Asia/Singapore', label: 'Asia/Singapore' },
  { value: 'Europe/London', label: 'Europe/London' },
  { value: 'Europe/Berlin', label: 'Europe/Berlin' },
  { value: 'Europe/Paris', label: 'Europe/Paris' },
  { value: 'America/New_York', label: 'America/New_York' },
  { value: 'America/Chicago', label: 'America/Chicago' },
  { value: 'America/Los_Angeles', label: 'America/Los_Angeles' },
  { value: 'Australia/Sydney', label: 'Australia/Sydney' },
  { value: 'UTC', label: 'UTC' },
] as const

export const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
] as const

export const LOCALES = [
  { value: 'en-IN', label: 'English (India)' },
  { value: 'en-US', label: 'English (United States)' },
  { value: 'en-GB', label: 'English (United Kingdom)' },
  { value: 'hi-IN', label: 'हिन्दी (भारत)' },
  { value: 'ar-AE', label: 'العربية (الإمارات)' },
  { value: 'de-DE', label: 'Deutsch (Deutschland)' },
  { value: 'fr-FR', label: 'Français (France)' },
] as const

export const ROLES = [
  { value: 'owner', label: 'Owner — full control, including billing and deletion' },
  { value: 'admin', label: 'Admin — manage members and every setting' },
  { value: 'editor', label: 'Editor — create and edit content' },
  { value: 'viewer', label: 'Viewer — read only' },
] as const

export const ROLE_VALUES = ['owner', 'admin', 'editor', 'viewer'] as const
