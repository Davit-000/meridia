type PageMeta = Readonly<{title: string; description: string}>;

/** The words of one page, for its tab, for a search and for a shared link. */
export const pageMeta = ({title, description}: PageMeta) => [
  {title: `${title} | Meridian`},
  {name: 'description', content: description},
  {property: 'og:title', content: title},
  {property: 'og:description', content: description},
];
