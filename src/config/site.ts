/**
 * Single source of truth for the canonical site URL on the client.
 * Mirrors process.env.SITE_URL on the server (default: https://kinetix3d.app).
 */
export const SITE_URL = (
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SITE_URL) ||
  'https://kinetix3d.app'
).replace(/\/+$/, '');

export function toSlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
