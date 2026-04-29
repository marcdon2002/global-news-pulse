import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

/** shadcn standard cn() helper */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Format an aggregate tone value.
 * null → "—"; otherwise sign-prefixed 2-decimal string e.g. "+3.21" or "-1.05"
 */
export function formatTone(n: number | null): string {
  if (n === null) return '—'
  const sign = n >= 0 ? '+' : ''
  return `${sign}${n.toFixed(2)}`
}

/**
 * Parse a GDELT seendate ("YYYYMMDDTHHMMSSZ") into a Date. The compact form
 * isn't accepted by `new Date(...)` directly — separators must be inserted
 * first. Returns null when unparseable.
 */
export function parseSeenDate(s: string): Date | null {
  if (!s) return null
  const normalized = s.replace(
    /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/,
    '$1-$2-$3T$4:$5:$6Z',
  )
  const date = new Date(normalized)
  return isNaN(date.getTime()) ? null : date
}

/**
 * Format a GDELT seendate string ("YYYYMMDDTHHMMSSZ") to a human-readable string.
 * Falls back gracefully if the string is unparseable.
 */
export function formatSeenDate(s: string): string {
  if (!s) return '—'
  const date = parseSeenDate(s)
  if (!date) return s
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZoneName: 'short',
  }).format(date)
}

/**
 * Format a percentage to 1 decimal place.
 * e.g. 34.567 → "34.6%"
 */
export function formatPercentage(n: number): string {
  return `${n.toFixed(1)}%`
}

/**
 * Format a number with locale-aware tabular formatting.
 * null → "—"
 */
export function formatNumber(n: number | null): string {
  if (n === null) return '—'
  return new Intl.NumberFormat('en-US').format(n)
}
