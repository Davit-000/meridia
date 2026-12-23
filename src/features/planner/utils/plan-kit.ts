import type {
  ChatMessage,
  ProviderSession,
  ToolSource,
} from '@tensorpass/aiconnect';
import type {Trip} from '#/features/planner/forms/trip-form/trip-form.schema';
import type {FitCheck} from '#/features/planner/utils/plan-findings';
import type {ModelRequest} from '#/integrations/ai-connect/trace';

import {finalAnswer, isToolError, runConversation} from '@tensorpass/aiconnect';
import {createChatGuard} from '@tensorpass/aiconnect/guards';

import {KitPlanSchema} from '#/features/planner/schemas/kit-plan-schema';
import {planProblem} from '#/features/planner/utils/plan-problem';
import {TOOL, ToolResults} from '#/features/shop-tools/schemas/tool-schemas';
import {guards} from '#/features/shop-tools/utils/guards';
import {shopTools} from '#/features/shop-tools/utils/shop-tools';
import {
  askForStructured,
  structuredOptions,
} from '#/integrations/ai-connect/structured-answer';
import {
  combineTools,
  onlyTools,
  tracedTools,
} from '#/integrations/ai-connect/tool-sources';
import {TRIPS} from '#/features/trips/data/trips';
import {tracedSession} from '#/integrations/ai-connect/trace';
import {UnusableAnswer} from '#/integrations/ai-connect/unusable-answer';
import {formatPrice, formatWeight} from '#/utils/format';

const SURFACE = 'Kit planner';
const FORMAT = 'kit_plan';

const TASK = `
You are the kit planner of Meridian Instruments, a shop for field measuring instruments.
Read the conditions of the trip first. An instrument that cannot work in them is refused.
Work out which readings the trip needs, then search the catalog for each one, with inStock set to true.
Respect the budget and the weight limit for the whole kit, quantities included. A small kit that covers the trip is better than a full one.
Read the guides that apply, for advice on calibration, batteries and taking readings.
`.trim();

const PROMPT = {
  full: `${TASK}\nFinish with a short summary of what you found. The plan itself is asked for afterwards.`,
  brief: `${TASK}\nYou can call tools only once, so make every call you need in one answer. After their results you write the plan itself, as the JSON object asked for.`,
};

/** Reads only: the planner has no write it could be talked into. */
const plannerTools = onlyTools(shopTools, [
  TOOL.searchInstruments,
  TOOL.getInstrument,
  TOOL.compareInstruments,
  TOOL.searchGuides,
  TOOL.getGuide,
]);

type Found = Readonly<{slug: string; available: number}>;

export type PlanStep = Readonly<{
  id: string;
  name: string;
  arguments: Record<string, unknown>;
  status: 'running' | 'done' | 'failed';
  /** The instruments its result holds, with the units free at that moment. */
  found: ReadonlyArray<Found>;
}>;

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

/** The instruments a tool result holds. The guides' results hold none. */
const instrumentsIn = (result: string): ReadonlyArray<Found> => {
  if (isToolError(result)) return [];
  const json: unknown = JSON.parse(result);
  const one = ToolResults.getInstrument.safeParse(json).data;
  const several = ToolResults.searchInstruments
    .pick({instruments: true})
    .safeParse(json).data;
  const facts = one ? [one.instrument] : (several?.instruments ?? []);
  return facts.map(({slug, available}) => ({slug, available}));
};

/**
 * The loop's last step offers no tools. Asking for the plan there saves the
 * request that would otherwise only sum up.
 */
const concludingWithPlan = (session: ProviderSession): ProviderSession => ({
  ...session,
  chat: (request) =>
    session.chat(
      request.tools
        ? request
        : {...request, options: structuredOptions(FORMAT, KitPlanSchema)},
    ),
});

type PlanRequest = Readonly<{
  session: ProviderSession;
  trip: Trip;
  /** At most three requests to the model, for an account that has few. */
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
  tools = plannerTools,
}: PlanRequest) => {
  const model = tracedSession(session, SURFACE, onRequest);
  const guard = createChatGuard(guards);
  const stock: Record<string, number> = {};
  const question: Array<ChatMessage> = [
    {role: 'system', content: brief ? PROMPT.brief : PROMPT.full},
    {role: 'user', content: describeTrip(trip)},
  ];

  const conversation = await runConversation({
    session: brief ? concludingWithPlan(model) : model,
    messages: question,
    tools: tracedTools(
      tripTools ? combineTools(tripTools, tools) : tools,
      SURFACE,
    ),
    maxSteps: brief ? 2 : 7,
    guard,
    signal,
    onToolCall: (call) => onStep({...call, status: 'running', found: []}),
    onToolResult: (call, result) => {
      const found = instrumentsIn(result);
      found.forEach(({slug, available}) => (stock[slug] = available));
      const status = isToolError(result) ? 'failed' : 'done';
      onStep({...call, status, found});
    },
  });
  if (!conversation.some(({role}) => role === 'tool')) {
    throw new UnusableAnswer(
      'The answer came without a look at the catalog, so there is no plan to trust. Try again, or connect an AI with a stronger model.',
    );
  }

  const asked: ChatMessage = {
    role: 'user',
    content: 'Write the plan for this trip as the JSON object asked for.',
  };
  return askForStructured({
    session: model,
    name: FORMAT,
    schema: KitPlanSchema,
    // Keeps the tool results in the envelopes the loop sent them in.
    messages: guard.forModel([
      ...question,
      ...(brief ? conversation.slice(0, -1) : conversation),
      ...(brief ? [] : [asked]),
    ]),
    given: brief ? finalAnswer(conversation)?.content : undefined,
    findProblem: (plan) => planProblem(plan, stock, trip, checkFit),
    signal,
  });
};
