type Reference = Readonly<{name: string; url: string}>;

type Finding = Readonly<{
  title: string;
  happens: string;
  /** What AI Connect's repository already has beside it, and how that differs. */
  beside?: Readonly<{words: string; links: ReadonlyArray<Reference>}>;
  reproduce: string;
  suggestion: string;
  /** The test that shows it, by its path from the root of the repository. */
  test: string;
}>;

/** The version and the commit of AI Connect that the findings were run on. */
export const FOUND_ON = {
  version: '0.1.26',
  commit: '9d8e164',
  date: '24 December 2026',
} as const;

const REPOSITORY = 'https://github.com/tensorpass/aiconnect';

/** Says how TensorPass counted free answers when it was written. */
export const COUNTING_URL = `${REPOSITORY}/pull/902`;

/** All of them in one line, for the top of the page. */
export const FINDINGS_IN_SHORT =
  'the model never learns what a second person decided, a chat can’t show what it used, and the last step of a run can’t ask for JSON.';

/**
 * What could be better in AI Connect. Each one has a test that passes only as
 * long as it is true, so an upgrade that solves one says so.
 */
export const FINDINGS: ReadonlyArray<Finding> = [
  {
    title: 'The model never learns what the second person decided',
    happens:
      'With useAiChat, the card shows the decision, but the model still reads “This action is waiting for approval”. If the visitor asks what came of it, that is all it knows.',
    beside: {
      words:
        'You have two neighbours of this: a decision that the card misses, and a request that is sent twice.',
      links: [
        {name: 'Issue 527', url: `${REPOSITORY}/issues/527`},
        {name: 'its fix 530', url: `${REPOSITORY}/pull/530`},
        {name: 'issue 1228', url: `${REPOSITORY}/issues/1228`},
      ],
    },
    reproduce:
      'let cosignOutcome return refused, ask another question and look at the messages of that request.',
    suggestion:
      'when the card settles, put the outcome in place of that tool result.',
    test: 'tests/browser/ai-connect-findings.spec.ts',
  },
  {
    title: 'A chat can’t show what it used',
    happens:
      'session.chat returns the tokens of a request, but a turn of useAiChat has none. So the planner has a bill, and the assistant can’t have one.',
    reproduce: 'use a session that returns usage, and look at the turn.',
    suggestion: 'put the sum of a turn’s requests on the turn.',
    test: 'tests/ai-connect-findings.test.ts',
  },
  {
    title: 'The last step of a run can’t ask for JSON',
    happens:
      'runConversation takes no request options, so structured data at the end costs one more request. With 3 free answers, that one counts.',
    reproduce:
      'pass options with a responseFormat. TypeScript refuses them, and the session never gets them.',
    suggestion:
      'an option for the last step, or an example in the docs of wrapping the session, which is what I do.',
    test: 'tests/ai-connect-findings.test.ts',
  },
];
