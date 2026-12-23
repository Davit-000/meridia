/** How long a link to a second person works. */
export const REQUEST_LIFE_MS = 10 * 60 * 1000;

const MINUTE = 60_000;

/**
 * How long to wait before asking again how a request stands. Quick while both
 * people sit in front of it, slower the longer nothing happens: each question
 * is one of the 100,000 requests and queries that the free plans give a day.
 */
export const watchInterval = (
  {opened, expiresAt}: Readonly<{opened: boolean; expiresAt: string}>,
  now = Date.now(),
) => {
  const age = REQUEST_LIFE_MS - (Date.parse(expiresAt) - now);
  if (opened) return age < 5 * MINUTE ? 1000 : 2500;
  if (age < 2 * MINUTE) return 1500;
  return age < 5 * MINUTE ? 3000 : 5000;
};
