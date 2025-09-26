import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Format APY percentage to 2 decimal places
 * @param apy - The APY value as a number
 * @returns Formatted string with % symbol
 */
export function formatApy(apy?: number | null): string {
  if (apy === null || apy === undefined || Number.isNaN(apy)) {
    return '—';
  }
  return `${(apy * 100).toFixed(2)}%`;
}

/** Format large USD amounts into human-friendly string e.g. 120.02M */
export function formatUsdCompact(value?: number): string {
  if (value === undefined || !Number.isFinite(value)) return 'TBD';
  const formatter = new Intl.NumberFormat('en', {
    notation: 'compact',
    compactDisplay: 'short',
    maximumFractionDigits: 2,
  });
  return `$${formatter.format(value)}`;
}

/**
 * Capitalize the first letter of a string
 * @param str - The string to capitalize
 * @returns String with first letter capitalized
 */
export function capitalize(str: string): string {
  if (!str) return str;
  return str.charAt(0).toUpperCase() + str.slice(1);
}
