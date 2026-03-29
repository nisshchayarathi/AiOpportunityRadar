// Minimal API client (placeholder).
// If you later add auth/headers, centralize it here.

const DEFAULT_API_BASE = 'http://localhost:4000';

export const API_BASE_URL = import.meta.env.VITE_API_URL || DEFAULT_API_BASE;

/**
 * @param {string} path
 */
export async function apiGet(path) {
  const res = await fetch(`${API_BASE_URL}${path}`);
  if (!res.ok) {
    const msg = await res.text().catch(() => '');
    throw new Error(`API error ${res.status}: ${msg || res.statusText}`);
  }
  return res.json();
}
