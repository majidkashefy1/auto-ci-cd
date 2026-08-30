/** Small input validation helpers (pure functions, unit tested). */

export type ValidationResult<T> = { ok: true; value: T } | { ok: false; error: string };

export function parsePositiveInt(raw: unknown): number | null {
  if (typeof raw === 'number') {
    return Number.isInteger(raw) && raw > 0 ? raw : null;
  }
  if (typeof raw !== 'string' || raw.length === 0) return null;
  if (!/^\d+$/.test(raw)) return null;
  const parsed = Number.parseInt(raw, 10);
  return parsed > 0 ? parsed : null;
}

export function validateName(raw: unknown): ValidationResult<string> {
  if (typeof raw !== 'string') return { ok: false, error: 'name must be a string' };
  const trimmed = raw.trim();
  if (trimmed.length < 1) return { ok: false, error: 'name must not be empty' };
  if (trimmed.length > 200) return { ok: false, error: 'name must be at most 200 characters' };
  return { ok: true, value: trimmed };
}

/** Collapse numeric path segments so metrics labels stay low-cardinality. */
export function normalizePath(path: string): string {
  const normalized = path
    .split('/')
    .map((segment) => (/^\d+$/.test(segment) ? ':id' : segment))
    .join('/');
  return normalized.length > 80 ? `${normalized.slice(0, 77)}...` : normalized;
}
