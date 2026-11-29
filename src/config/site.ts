/**
 * Single source of truth for the canonical site URL on the client.
 * Mirrors process.env.SITE_URL on the server (default: https://physica360.github.io).
 */
export const SITE_URL = (
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SITE_URL) ||
  'https://physica360.github.io'
).replace(/\/+$/, '');

export const CONTACT_EMAIL = (
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_CONTACT_EMAIL) ||
  'jayshripatil5815@gmail.com'
).trim();

export function toSlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
