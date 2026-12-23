/**
 * - `form`: it holds no JSON object of the shape asked for.
 * - `empty`: there is nothing in it.
 * - `cut`: it ran into the limit of its length.
 * - `withheld`: the provider or a guard of the page stopped it.
 * - `refused`: it could be read, and a check of the site refused what it says.
 */
export type Unusable = 'form' | 'empty' | 'cut' | 'withheld' | 'refused';

type Reason = Readonly<{
  because: Unusable;
  /** How many answers were read before the page gave up. */
  answers?: number;
}>;

/** What the model answered is of no use here. The message is for the visitor. */
export class UnusableAnswer extends Error {
  override name = 'UnusableAnswer';
  readonly because: Unusable;
  readonly answers: number;

  constructor(message: string, {because, answers = 1}: Reason) {
    super(message);
    this.because = because;
    this.answers = answers;
  }
}
