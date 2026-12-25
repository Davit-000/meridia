import type {Trip} from '#/features/planner/forms/trip-form/trip-form.schema';
import type {KitPlan} from '#/features/planner/schemas/kit-plan-schema';
import type {TripConditions} from '#/features/trips/schemas/conditions-schema';
import type {Answerer} from '#/features/visitor-ai/utils/answerer';
import type {ModelRequest} from '#/integrations/ai-connect/trace';
import type {AnsweredBy} from '#/integrations/ai-connect/use-visitor-ai';

/** The most requests that a brief plan sends to the model: see `planKit`. */
export const BRIEF_PLAN_REQUESTS = 3;

/**
 * The most free answers that it takes: one for the lookups with the plan that
 * comes out of them, and one for a correction.
 */
export const BRIEF_PLAN_ANSWERS = 2;

/** One lookup of a plan. */
export type PlanStep = Readonly<{
  id: string;
  name: string;
  arguments: Record<string, unknown>;
  status: 'running' | 'done' | 'failed';
  /** The instruments its result holds, with the units free at that moment. */
  found: ReadonlyArray<Readonly<{slug: string; available: number}>>;
}>;

/** One try at a plan, with everything that really happened in it. */
export type PlanRun = Readonly<{
  id: number;
  trip: Trip;
  answerer: Answerer;
  /** The account that answers. */
  by: AnsweredBy;
  /** What the shop checked against. Null without a forecast. */
  conditions: TripConditions | null;
  steps: ReadonlyArray<PlanStep>;
  requests: ReadonlyArray<ModelRequest>;
  startedAt: number;
  endedAt?: number;
  plan?: KitPlan;
}>;
