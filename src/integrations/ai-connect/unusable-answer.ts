/** The model answered twice in a form the page could not use. */
export class UnusableAnswer extends Error {
  override name = 'UnusableAnswer';
}
