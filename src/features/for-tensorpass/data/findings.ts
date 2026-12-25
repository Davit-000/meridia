type Reference = Readonly<{name: string; url: string}>;

type Finding = Readonly<{
  title: string;
  happens: string;
  /** What AI Connect's repository has about it by now. */
  beside?: Readonly<{words: string; links: ReadonlyArray<Reference>}>;
  suggestion: string;
  /** The test that shows it, by its path from the root of the repository. */
  test: string;
}>;

/** The version and the commit of AI Connect that the findings were run on. */
export const FOUND_ON = {
  version: '0.1.27',
  commit: 'aa4f3a5',
  date: '25 December 2026',
} as const;

const REPOSITORY = 'https://github.com/tensorpass/aiconnect';

/** Says how TensorPass counts free answers since 21 December 2026. */
export const COUNTING_URL = `${REPOSITORY}/releases/tag/v0.1.27`;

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
      'With useAiChat, the card shows the decision, but the model still reads “This action is waiting for approval”.',
    beside: {
      words:
        'Someone reported it on 25 December 2026, with a fix that is open:',
      links: [
        {name: 'issue 1418', url: `${REPOSITORY}/issues/1418`},
        {name: 'pull request 1419', url: `${REPOSITORY}/pull/1419`},
      ],
    },
    suggestion:
      'when the card settles, put the outcome in place of that tool result.',
    test: 'tests/browser/ai-connect-findings.spec.ts',
  },
  {
    title: 'A chat can’t show what it used',
    happens:
      'session.chat returns the tokens of a request, but a turn of useAiChat has none. So the planner has a bill, and the assistant can’t have one.',
    suggestion: 'put the sum of a turn’s requests on the turn.',
    test: 'tests/ai-connect-findings.test.ts',
  },
  {
    title: 'The last step of a run can’t ask for JSON',
    happens:
      'runConversation takes no request options, so structured data at the end costs one more request. With 3 free answers, that one counts as a question of its own.',
    suggestion:
      'an option for the last step, or an example of wrapping the session, which is what I do.',
    test: 'tests/ai-connect-findings.test.ts',
  },
];
