/** Words that say nothing about what someone is looking for. */
const STOP_WORDS = new Set(
  (
    'a an and any are at be best can do does for from get give have how i in is it me my need ' +
    'of on or please show something tell that the this to under use want what when where which ' +
    'with work works you your instrument instruments'
  ).split(' '),
);

/** Folds simple plurals, so "bearings" finds "bearing". */
const singular = (word: string) => {
  if (word.length > 4 && word.endsWith('ies')) return `${word.slice(0, -3)}y`;
  return word.length > 3 && word.endsWith('s') && !word.endsWith('ss')
    ? word.slice(0, -1)
    : word;
};

export const wordsOf = (text: string) =>
  (
    text
      .normalize('NFKD')
      .replace(/\p{M}/gu, '')
      .toLowerCase()
      .match(/[\p{L}\p{N}]+/gu) ?? []
  )
    .filter((word) => !STOP_WORDS.has(word))
    .map(singular);

type Field = Readonly<{text: string; weight: number}>;

/** 1 for the word itself, half for a word still being typed or a close one. */
const match = (needle: string, words: ReadonlyArray<string>) => {
  if (words.includes(needle)) return 1;
  const close = words.some(
    (word) =>
      word.startsWith(needle) || (word.length > 3 && needle.startsWith(word)),
  );
  return close && needle.length > 2 ? 0.5 : 0;
};

/**
 * Keeps the items that match at least one word, best first. Each word counts on
 * its own, so a whole sentence works as a query. A query of stop words alone
 * keeps every item in its order.
 */
export const rank = <T>(
  items: ReadonlyArray<T>,
  query: string,
  fieldsOf: (item: T) => Array<Field>,
): Array<T> => {
  const needles = [...new Set(wordsOf(query))];
  if (needles.length === 0) return [...items];

  return items
    .map((item) => {
      const fields = fieldsOf(item).map(({text, weight}) => ({
        words: wordsOf(text),
        weight,
      }));
      const score = needles.reduce(
        (sum, needle) =>
          sum +
          Math.max(
            ...fields.map(({words, weight}) => match(needle, words) * weight),
          ),
        0,
      );
      return {item, score};
    })
    .filter(({score}) => score > 0)
    .sort((a, b) => b.score - a.score)
    .map(({item}) => item);
};
