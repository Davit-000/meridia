export function readText(value: unknown, field: string, max: number): { text: string } | { error: string } {
  if (value === undefined || value === null || value === '') {
    return { text: '' };
  }
  if (typeof value !== 'string') {
    return { error: `${field} must be text, or left out. It was ${JSON.stringify(value)}.` };
  }
  const text = value.trim();
  if (text.length > max) {
    return { error: `${field} must be at most ${max} characters.` };
  }
  return { text };
}

export function readEnum<T extends string>(
  value: unknown,
  field: string,
  allowed: readonly T[],
): { value: T | null } | { error: string } {
  if (value === undefined || value === null || value === '') {
    return { value: null };
  }
  if (typeof value !== 'string') {
    return { error: `${field} must be one of ${allowed.join(', ')}, or left out.` };
  }
  const match = allowed.find((item) => item === value.trim().toLowerCase());
  if (!match) {
    return { error: `${field} must be one of ${allowed.join(', ')}. It was ${JSON.stringify(value)}.` };
  }
  return { value: match };
}

// A model may write a number as text, such as "120". Null or no value means the filter is off.
export function readNumber(
  value: unknown,
  field: string,
  bounds: { min: number; max: number },
): { value: number | null } | { error: string } {
  if (value === undefined || value === null || value === '') {
    return { value: null };
  }
  const number = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
  if (typeof number !== 'number' || !Number.isFinite(number)) {
    return { error: `${field} must be a number, or left out. It was ${JSON.stringify(value)}.` };
  }
  if (number < bounds.min || number > bounds.max) {
    return { error: `${field} must be between ${bounds.min} and ${bounds.max}.` };
  }
  return { value: number };
}

export function readLimit(value: unknown, fallback: number, max: number): { limit: number } | { error: string } {
  const parsed = readNumber(value, 'limit', { min: 1, max });
  if ('error' in parsed) {
    return parsed;
  }
  return { limit: parsed.value ?? fallback };
}
