/**
 * Single source of truth for the canonical site URL and core metadata on the client.
 * Mirrors process.env.SITE_URL on the server (default: https://physica360.github.io).
 * Pure TypeScript only (Node `tsx`-safe for prerender and SEO scripts).
 */
export const SITE_NAME = 'Physica360';
export const CREATOR_NAME = 'Swaraj Patil';
export const STUDIO_NAME = 'Physica360 Lab';
export const CREATOR_PORTFOLIO_URL = 'https://swarajpatil1.netlify.app';

export const SITE_URL = (
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SITE_URL) ||
  'https://physica360.github.io'
).replace(/\/+$/, '');

export const CONTACT_EMAIL = (
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_CONTACT_EMAIL) ||
  'jayshripatil5815@gmail.com'
).trim();

export const GITHUB_REPO_URL = 'https://github.com/physica360/physica360.github.io';
export const GITHUB_ISSUES_URL = 'https://github.com/physica360/physica360.github.io/issues';

export const EDUCATIONAL_DISCLAIMER =
  'Physica360 3D simulations, AI-generated models, and project guides are interactive educational and visual aids intended for learning and classroom demonstration—not certified engineering, medical, or laboratory safety validation.';

export function toSlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
