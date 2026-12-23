/** Longer ones would not fit beside the points of a game. */
const LONGEST = 24;

/** The wallet's own choice for each answer, and no account. */
const NO_ACCOUNT = 'Auto';

/**
 * The name of an account as this page may say it, or undefined when it names
 * none. It comes from a wallet, so it can be anything: it is only ever shown as
 * text, on one line, without signs that cannot be seen, and cut when it is long.
 */
export const accountName = (given: string) => {
  const name = given
    .replace(/\s+/g, ' ')
    .replace(/\p{C}/gu, '')
    // Two marks on one letter are writing, and thirty are a prank.
    .replace(/(\p{M}{2})\p{M}+/gu, '$1')
    .trim();
  if (name === NO_ACCOUNT || !/[\p{L}\p{N}]/u.test(name)) return undefined;
  const signs = [...name];
  return signs.length > LONGEST
    ? `${signs
        .slice(0, LONGEST - 1)
        .join('')
        .trimEnd()}…`
    : name;
};
