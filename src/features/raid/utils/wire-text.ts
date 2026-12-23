const TOKEN = /\bv1\.[\w-]{24,}\.[\w-]{20,}/g;

/** An approval is long, and nobody needs all of it to follow the call. */
const shortened = (text: string) =>
  text.replace(TOKEN, (token) => `${token.slice(0, 22)}…${token.slice(-10)}`);

/** What went over the wire, laid out for reading. */
export const wireText = (value: unknown) =>
  shortened(typeof value === 'string' ? value : JSON.stringify(value, null, 2));
