import { stringifyValue } from '@agoric/web-components';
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
 * Formats USD amounts with consistent precision handling.
 *
 * Display Rules:
 * - Round all displayed USD values to two decimal places
 * - If a value is less than $0.01 but greater than $0, display it as "<0.01"
 * - If a value is exactly zero, display 0.00
 * - Amounts should be calculated from precise values, then rounded once at the end
 *
 * @param value - The numeric value to format
 * @returns Formatted number string (e.g., "1.23", "<0.01", "0.00")
 *
 * @example
 * formatUSD(1.23456)     // "1.23"
 * formatUSD(0.005)       // "<0.01"
 * formatUSD(0)           // "0.00"
 * formatUSD(1234.56)     // "1,234.56"
 * formatUSD(-5.50)       // "-5.50"
 */
export function formatUsd(value: number | bigint): string {
  if (typeof value === 'bigint')
    value = Number(stringifyValue(value, 'nat', 6));

  // Handle NaN and Infinity
  if (!isFinite(value) || value === 0) {
    return '0.00';
  }

  // Handle small positive values less than 0.01
  if (value > 0 && value < 0.01) {
    return '<0.01';
  }

  // Round to 2 decimal places and keep two digits
  const rounded = (Math.round(value * 100) / 100).toFixed(2);

  // Format with thousands separators manually
  const [integerPart, decimalPart] = rounded.split('.');
  const formattedInteger = Number(integerPart).toLocaleString('en-US');

  return `${formattedInteger}.${decimalPart}`;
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
