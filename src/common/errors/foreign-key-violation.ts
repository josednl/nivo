const FOREIGN_KEY_VIOLATION_CODE = '23503';
const MAX_CAUSE_DEPTH = 5;

function hasForeignKeyViolationSignature(value: unknown): boolean {
  if (typeof value !== 'object' || value === null) return false;

  const candidate = value as { name?: unknown; code?: unknown };
  return candidate.name === 'PostgresError' && candidate.code === FOREIGN_KEY_VIOLATION_CODE;
}

export function isForeignKeyViolation(error: unknown): boolean {
  const seen = new Set<unknown>();
  let current: unknown = error;
  let depth = 0;

  while (current !== null && typeof current === 'object' && depth < MAX_CAUSE_DEPTH) {
    if (seen.has(current)) return false;
    seen.add(current);

    if (hasForeignKeyViolationSignature(current)) return true;

    current = (current as { cause?: unknown }).cause;
    depth += 1;
  }

  return false;
}
