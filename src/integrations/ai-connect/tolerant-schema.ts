import {z} from 'zod';

/** Ends at a word, with a sign that something is missing. */
const shortened = (text: string, most: number) => {
  if (text.length <= most) return text;
  const start = text.slice(0, most - 1);
  // Half of a sign outside the first plane is none.
  const whole = start.replace(/[\uD800-\uDBFF]$/, '');
  return `${whole.replace(/\s+\S*$/, '') || whole}…`;
};

/** A text that only explains something. Its end may go when it is too long. */
export const shortText = (most: number) =>
  z.preprocess(
    (value) => (typeof value === 'string' ? shortened(value, most) : value),
    z.string().max(most),
  );

/** A list that only explains something. The last ones may go. */
export const shortList = <T extends z.ZodType>(item: T, most: number) =>
  z.preprocess(
    (value) => (Array.isArray(value) ? value.slice(0, most) : value),
    z.array(item).max(most),
  );
