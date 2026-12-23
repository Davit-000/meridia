import type {
  ChatMessage,
  ChatResponse,
  ProviderSession,
  ToolSource,
} from '@tensorpass/aiconnect';
import type {Trip} from '#/features/planner/forms/trip-form/trip-form.schema';
import type {KitPlan} from '#/features/planner/schemas/kit-plan-schema';
import type {PlanStep} from '#/features/planner/utils/plan-run';
import type {FitCheck} from '#/features/trips/utils/instrument-checks';
import type {ModelRequest} from '#/integrations/ai-connect/trace';

import {isToolError, runConversation} from '@tensorpass/aiconnect';
import {GuardStop, createChatGuard} from '@tensorpass/aiconnect/guards';

import {KitPlanSchema} from '#/features/planner/schemas/kit-plan-schema';
import {GUIDES} from '#/features/guides/data/guides';
import {planProblem, planRefusal} from '#/features/planner/utils/plan-problem';
import {BRIEF_PLAN_REQUESTS} from '#/features/planner/utils/plan-run';
import {TOOL} from '#/features/shop-tools/schemas/tool-schemas';
import {guards} from '#/features/shop-tools/utils/guards';
import {instrumentsIn} from '#/features/shop-tools/utils/read-result';
import {shopTools} from '#/features/shop-tools/utils/shop-tools';
import {
  StructuredChat,
  inShape,
} from '#/integrations/ai-connect/structured-answer';
import {
  combineTools,
  onlyTools,
  tracedTools,
} from '#/integrations/ai-connect/tool-sources';
import {TRIPS} from '#/features/trips/data/trips';
import {tracedCheck, tracedSession} from '#/integrations/ai-connect/trace';
import {UnusableAnswer} from '#/integrations/ai-connect/unusable-answer';
import {formatPrice, formatWeight} from '#/utils/format';

const SURFACE = 'Kit planner';

const TASK = `
You are the kit planner of Meridian Instruments, a shop for field measuring instruments.
Read the conditions of the trip first. An instrument that cannot work in them is refused.
Work out which readings the trip needs, then search the catalog for each one, with inStock set to true.
Respect the budget and the weight limit for the whole kit, quantities included. A small kit that covers the trip is better than a full one.
Read the guides that apply, for advice on calibration, batteries and taking readings. Give no advice that is in none of them.
`.trim();

/**
 * The conditions, a search for each of six lines, a closer look at some, and the
 * guides. AI Connect would run 8 and drop the rest without a word.
 */
const MOST_LOOKUPS = 14;

const PROMPT = {
  full: `${TASK}\nFinish with a short summary of what you found. The plan itself is asked for afterwards.`,
  // Nobody can look for a guide and read it in one answer, so they are named.
  brief: `${TASK}
You can call tools only once, so make every call you need in one answer, ${MOST_LOOKUPS} at most. ${TOOL.getGuide} takes one of these slugs:
${GUIDES.map(({slug, title}) => `- ${slug}: ${title}`).join('\n')}
After their results you write the plan itself. ${inShape(KitPlanSchema)}`,
};

/** Reads only: the planner has no write it could be talked into. */
const LOOKUPS = [
  TOOL.searchInstruments,
  TOOL.getInstrument,
  TOOL.compareInstruments,
  TOOL.getGuide,
];

/** A brief plan has the slugs of the guides, and no second look to search them. */
const lookups = (tools: ToolSource, brief: boolean) =>
  onlyTools(tools, brief ? LOOKUPS : [...LOOKUPS, TOOL.searchGuides]);

/** The guards read what the visitor asks and what the AI writes. */
const stoppedBy = ({stage}: GuardStop) =>
  new UnusableAnswer(
    stage === 'question'
      ? 'A guard of this page took your trip for an order to the AI. Describe it in other words.'
      : 'A guard of this page stopped the answer of the AI, so there is no plan. Try again.',
    {because: 'withheld'},
  );

const describeTrip = ({
  place,
  description,
  days,
  budgetUsd,
  maxWeightGrams,
}: Trip) =>
  [
    `Path: ${TRIPS[place].name}, ${TRIPS[place].region}`,
    `Trip: ${description}`,
    `Length: ${days} ${days === 1 ? 'day' : 'days'}`,
    budgetUsd
      ? `Budget for the whole kit: ${formatPrice(budgetUsd)}`
      : 'Budget: none given',
    maxWeightGrams
      ? `Weight limit for the whole kit: ${formatWeight(maxWeightGrams)}`
      : 'Weight limit: none given',
  ].join('\n');

type PlanRequest = Readonly<{
  session: ProviderSession;
  trip: Trip;
  /** At most `BRIEF_PLAN_REQUESTS` to the model, for an account that has few. */
  brief: boolean;
  signal: AbortSignal;
  onStep: (step: PlanStep) => void;
  onRequest?: (request: ModelRequest) => void;
  /** Tools of the trip itself, beside those of the shop. */
  tripTools?: ToolSource;
  checkFit?: FitCheck;
  tools?: ToolSource;
}>;

/**
 * An agent loop over the shop's tools, then one structured answer. The model
 * picks and explains; the shop checks each pick and does the arithmetic.
 */
export const planKit = async ({
  session,
  trip,
  brief,
  signal,
  onStep,
  onRequest,
  tripTools,
  checkFit,
  tools = shopTools,
}: PlanRequest): Promise<KitPlan> => {
  const model = tracedSession(session, SURFACE, onRequest);
  const guard = createChatGuard(guards);
  const stock: Record<string, number> = {};
  /** The tools that gave a result. */
  const looked = new Set<string>();
  const question: Array<ChatMessage> = [
    {role: 'system', content: brief ? PROMPT.brief : PROMPT.full},
    {role: 'user', content: describeTrip(trip)},
  ];
  const chat = new StructuredChat({
    session: model,
    name: 'kit_plan',
    schema: KitPlanSchema,
    // The lookups took the first one.
    requests: brief ? BRIEF_PLAN_REQUESTS - 1 : undefined,
  });

  /**
   * The last step of a brief loop offers no tools. Asking for the plan there
   * saves the request that would otherwise only sum up.
   */
  let given: ChatResponse | undefined;
  const concluding: ProviderSession = {
    ...model,
    chat: async (request) => {
      if (request.tools) return model.chat(request);
      given = await chat.chat(request);
      const {message} = given;
      // The loop ends at an empty answer. Ours is read below, with its reason.
      return {
        ...given,
        message: {...message, content: message.content || '{}'},
      };
    },
  };

  const conversation = await runConversation({
    session: brief ? concluding : model,
    messages: question,
    tools: tracedTools(
      tripTools
        ? combineTools(tripTools, lookups(tools, brief))
        : lookups(tools, brief),
      SURFACE,
    ),
    maxSteps: brief ? 2 : 7,
    maxToolCalls: MOST_LOOKUPS,
    guard,
    signal,
    onToolCall: (call) => onStep({...call, status: 'running', found: []}),
    onToolResult: (call, result) => {
      const found = instrumentsIn(result).map(({slug, available}) => ({
        slug,
        available,
      }));
      found.forEach(({slug, available}) => (stock[slug] = available));
      const status = isToolError(result) ? 'failed' : 'done';
      if (status === 'done') looked.add(call.name);
      onStep({...call, status, found});
    },
  }).catch((error: unknown) => {
    throw error instanceof GuardStop ? stoppedBy(error) : error;
  });
  if (!conversation.some(({role}) => role === 'tool')) {
    throw new UnusableAnswer(
      'The answer came without a look at the catalog, so there is no plan to trust. Try again, or connect an AI with a stronger model.',
      {because: 'refused'},
    );
  }

  const asked: ChatMessage = {
    role: 'user',
    content: `Write the plan for this trip. ${inShape(KitPlanSchema)}`,
  };
  /** What the shop said to each plan, in words for the visitor. */
  const refusals: Array<string | null> = [];
  const plan = await chat
    .answer({
      // Keeps the tool results in the envelopes the loop sent them in.
      messages: guard.forModel([
        ...question,
        ...(brief ? conversation.slice(0, -1) : [...conversation, asked]),
      ]),
      given,
      findProblem: tracedCheck(SURFACE, (written) => {
        refusals.push(planRefusal(written, stock, trip, checkFit));
        return planProblem(written, stock, trip, checkFit);
      }),
      signal,
    })
    .catch((error: unknown) => {
      if (!(error instanceof UnusableAnswer)) throw error;
      if (error.because !== 'refused') throw error;
      throw new UnusableAnswer(
        `The shop refused the plan${error.answers > 1 ? ', and the corrected one as well' : ''}. ${refusals.at(-1)} Try again, or change the trip.`,
        error,
      );
    });
  // Advice that comes from no guide is made up.
  return looked.has(TOOL.getGuide) ? plan : {...plan, advice: []};
};
