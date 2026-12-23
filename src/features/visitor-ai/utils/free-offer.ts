import type {FreeAnswersState} from '@tensorpass/aiconnect';

/** What TensorPass gives a visitor of a site in 24 hours. */
const FREE_ANSWERS = 3;

const answers = (count: number) =>
  `${count} free ${count === 1 ? 'answer' : 'answers'}`;

type Offer = Readonly<{title: string; description: string}>;

/** What to tell a visitor of the free answers, for a task of so many requests. */
export const freeOffer = (
  {left, ended}: FreeAnswersState,
  requests: number,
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
  if (count < requests) {
    return {
      title: `You have ${answers(count)} left`,
      description: `One ${task} can take ${requests}, so it needs your own AI. One is enough for a search in the catalog.`,
    };
  }
  return {
    title:
      left === null
        ? `No AI account? Your first ${answers(count)} are on TensorPass`
        : `You have ${answers(count)} left, with no account`,
    description: `${requests > 1 ? `One ${task} can take ${requests === count ? 'all ' : ''}${requests}. ` : ''}They come from free models, whose providers may train on what you write.`,
  };
};
