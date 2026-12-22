import type {
  ChatMessage,
  ProviderSession,
  ToolCall,
} from '@tensorpass/aiconnect';
import type {Trip} from '#/features/planner/forms/trip-form/trip-form.schema';

import {isToolError, runConversation} from '@tensorpass/aiconnect';
import {createChatGuard} from '@tensorpass/aiconnect/guards';

import {KitPlanSchema} from '#/features/planner/schemas/kit-plan-schema';
import {planProblem} from '#/features/planner/utils/plan-problem';
import {guards} from '#/features/shop-tools/utils/guards';
import {shopTools} from '#/features/shop-tools/utils/shop-tools';
import {askForStructured} from '#/integrations/ai-connect/structured-answer';
import {onlyTools, tracedTools} from '#/integrations/ai-connect/tool-sources';
import {tracedSession} from '#/integrations/ai-connect/trace';
import {TOOL, ToolResults} from '#/features/shop-tools/schemas/tool-schemas';
import {formatPrice, formatWeight} from '#/utils/format';

const PLANNER_PROMPT = `
You are the kit planner of Meridian Instruments, a shop for field measuring instruments.
Work out which readings the trip needs, then search the catalog for each one, with inStock set to true.
Respect the budget and the weight limit for the whole kit, quantities included. A small kit that covers the trip is better than a full one.
Read the guides that apply, for advice on calibration, batteries and taking readings.
Finish with a short summary of what you found. The plan itself is asked for afterwards.
`.trim();

/** Reads only: the planner has no write it could be talked into. */
const plannerTools = tracedTools(
  onlyTools(shopTools, [
    TOOL.searchInstruments,
    TOOL.getInstrument,
    TOOL.compareInstruments,
    TOOL.searchGuides,
    TOOL.getGuide,
  ]),
  'Kit planner',
);

export type PlanStep = Readonly<{
  id: string;
  name: string;
  arguments: Record<string, unknown>;
  status: 'running' | 'done' | 'failed';
}>;

const describeTrip = ({description, days, budgetUsd, maxWeightGrams}: Trip) =>
  [
    `Trip: ${description}`,
    `Length: ${days} ${days === 1 ? 'day' : 'days'}`,
    budgetUsd
      ? `Budget for the whole kit: ${formatPrice(budgetUsd)}`
      : 'Budget: none given',
    maxWeightGrams
      ? `Weight limit for the whole kit: ${formatWeight(maxWeightGrams)}`
      : 'Weight limit: none given',
  ].join('\n');

/** The stock a tool result mentions, by slug. */
const stockIn = ({name}: ToolCall, result: string) => {
  if (isToolError(result)) return [];
  const json: unknown = JSON.parse(result);
  const one = ToolResults.getInstrument.safeParse(json);
  const found =
    name === TOOL.getInstrument && one.success
      ? [one.data.instrument]
      : (ToolResults.searchInstruments.pick({instruments: true}).safeParse(json)
          .data?.instruments ?? []);
  return found.map(({slug, available}) => [slug, available] as const);
};

/**
 * An agent loop over the shop's tools, then one structured answer. The model
 * picks and explains; the shop checks each pick and does the arithmetic.
 */
export const planKit = async (
  session: ProviderSession,
  trip: Trip,
  signal: AbortSignal,
  onStep: (step: PlanStep) => void,
) => {
  const model = tracedSession(session, 'Kit planner');
  const guard = createChatGuard(guards);
  const stock: Record<string, number> = {};
  const question: Array<ChatMessage> = [
    {role: 'system', content: PLANNER_PROMPT},
    {role: 'user', content: describeTrip(trip)},
  ];

  const found = await runConversation({
    session: model,
    messages: question,
    tools: plannerTools,
    maxSteps: 7,
    guard,
    signal,
    onToolCall: (call) => onStep({...call, status: 'running'}),
    onToolResult: (call, result) => {
      Object.assign(stock, Object.fromEntries(stockIn(call, result)));
      onStep({...call, status: isToolError(result) ? 'failed' : 'done'});
    },
  });

  return askForStructured({
    session: model,
    name: 'kit_plan',
    schema: KitPlanSchema,
    // Keeps the tool results in the envelopes the loop sent them in.
    messages: guard.forModel([
      ...question,
      ...found,
      {
        role: 'user',
        content: 'Write the plan for this trip as the JSON object asked for.',
      },
    ]),
    findProblem: (plan) => planProblem(plan, stock, trip),
    signal,
  });
};
