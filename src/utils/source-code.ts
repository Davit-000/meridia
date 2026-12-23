export const REPOSITORY_URL = 'https://github.com/Davit-000/meridia';

/** Where a file of the repository can be read, by its path from the root. */
export const sourceUrl = (path: string) =>
  `${REPOSITORY_URL}/blob/main/${path}`;
