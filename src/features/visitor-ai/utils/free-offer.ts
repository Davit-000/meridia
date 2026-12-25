import type {FreeAnswersState} from '@tensorpass/aiconnect';

/** What TensorPass gives a visitor of a site in 24 hours. */
const FREE_ANSWERS = 3;

const answers = (count: number) =>
  `${count} free ${count === 1 ? 'answer' : 'answers'}`;

const allOf = (count: number) => (count === 2 ? 'both' : `all ${count}`);

type Offer = Readonly<{title: string; description: string}>;

/**
 * A few words beside a button that starts a task of so many free answers, or
 * null when this visitor has too few of them, or none.
 */
export const freeHint = (
  free: FreeAnswersState | undefined,
  needed: number,
) => {
  if (!free || free.ended) return null;
  const count = free.left ?? FREE_ANSWERS;
  if (count < needed) return null;
  return `${answers(count)}${count < FREE_ANSWERS ? ' left' : ''}, no sign-up`;
};

/** What to tell a visitor of the free answers, for a task that can take so many. */
export const freeOffer = (
  {left, ended}: FreeAnswersState,
  needed: number,
  task = 'plan',
): Offer | null => {
  if (ended) {
    return ended === 'free_used'
      ? {
          title: 'Your free answers are used up for now',
          description:
            'TensorPass gives 3 in 24 hours. Connect your own AI to go on.',
        }
      : null;
  }
  const count = left ?? FREE_ANSWERS;
  if (count < needed) {
    return {
      title: `You have ${answers(count)} left`,
      description: `One ${task} can take ${needed}, so it needs your own AI. One is enough for a search in the catalog.`,
    };
  }
  return {
    title:
      left === null
        ? `No AI account? Your first ${answers(count)} are on TensorPass`
        : `You have ${answers(count)} left, with no account`,
    description: `${needed > 1 ? `One ${task} can take ${needed === count ? allOf(needed) : needed}. ` : ''}They come from free models, whose providers may train on what you write.`,
  };
};
