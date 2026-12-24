type JsonObject = Readonly<Record<string, unknown>>;

/** What a reasoning model writes before its answer, where nobody took it out. */
const THOUGHTS = /<(think|thinking|reasoning)>[\s\S]*?<\/\1>/gi;
const END_OF_THOUGHTS = /^[\s\S]*<\/(?:think|thinking|reasoning)>/i;
const UNENDED_THOUGHTS = /<(?:think|thinking|reasoning)>[\s\S]*$/i;

const withoutThoughts = (text: string) =>
  text
    .replace(THOUGHTS, '')
    .replace(END_OF_THOUGHTS, '')
    .replace(UNENDED_THOUGHTS, '');

/** Some models write null for a field that they leave out. */
const withoutNulls = (value: unknown): unknown => {
  if (Array.isArray(value)) {
    return value.filter((item) => item !== null).map(withoutNulls);
  }
  if (typeof value !== 'object' || value === null) return value;
  return Object.fromEntries(
    Object.entries(value)
      .filter(([, item]) => item !== null)
      .map(([key, item]) => [key, withoutNulls(item)]),
  );
};

/** Where the object that begins at `from` ends, or -1 when it never does. */
const endOfObject = (text: string, from: number) => {
  let depth = 0;
  let quoted = false;
  for (let at = from; at < text.length; at += 1) {
    const sign = text[at];
    if (quoted) {
      if (sign === '\\') at += 1;
      else if (sign === '"') quoted = false;
    } else if (sign === '"') quoted = true;
    else if (sign === '{') depth += 1;
    else if (sign === '}' && --depth === 0) return at + 1;
  }
  return -1;
};

const parsed = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
};

/**
 * The JSON objects in what a model wrote, whatever words or fences stand around
 * them. Only whole ones, and none from within another: a part of an answer that
 * was cut off is not an answer.
 */
export const jsonObjectsIn = (written: string): ReadonlyArray<JsonObject> => {
  const text = withoutThoughts(written);
  const found: Array<JsonObject> = [];
  let at = text.indexOf('{');
  while (at !== -1) {
    const end = endOfObject(text, at);
    if (end === -1) {
      // Either a brace in a sentence, or an answer that was cut off.
      if (/^\{\s*"/.test(text.slice(at))) break;
      at = text.indexOf('{', at + 1);
      continue;
    }
    const value = parsed(text.slice(at, end));
    if (value) found.push(withoutNulls(value) as JsonObject);
    at = text.indexOf('{', end);
  }
  return found;
};
