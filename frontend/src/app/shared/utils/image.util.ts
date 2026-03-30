/**
* Image utility functions
*/
export const FALLBACK_IMG = '/assets/images/default-watch.png';

export function normalizeImage(src: string | undefined): string | undefined {
  if (!src) return undefined;
  const s = String(src).trim();
  // Remote URLs or data URLs – keep as-is
  if (/^(https?:)?\/\//i.test(s) || s.startsWith('data:')) {
    return s;
  }
  // New system: we only store filenames like "1.jpg" in the database.
  // We want to serve them locally via /uploads, proxied to the backend.

  // If already starts with /uploads or uploads/, normalize to /uploads/...
  if (s.startsWith('/uploads')) {
    return s;
  }
  if (s.startsWith('uploads/')) {
    return `/${s}`;
  }
  // If it's just a bare filename (no slash), assume /uploads/<filename>
  if (!s.includes('/')) {
    return `/uploads/${s}`;
  }
  // Fallback: return as-is for any other relative paths (e.g. /assets/...)
  return s.startsWith('/') ? s : `/${s}`;
}

