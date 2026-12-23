import type {FC, ReactNode} from 'react';
import type {Trip} from '#/features/planner/forms/trip-form/trip-form.schema';
import type {KitPlan} from '#/features/planner/schemas/kit-plan-schema';
import type {PlanStep} from '#/features/planner/utils/plan-kit';
import type {TripConditions} from '#/features/trips/schemas/conditions-schema';
import type {Answerer} from '#/features/visitor-ai/utils/answerer';
import type {ModelRequest} from '#/integrations/ai-connect/trace';

import {createContext, use, useState} from 'react';
import {useRouter} from '@tanstack/react-router';
import {useQueryClient} from '@tanstack/react-query';
import {toast} from 'sonner';

import {instrumentBySlug} from '#/features/catalog/data/instruments';
import {TRIPS} from '#/features/trips/data/trips';
import {conditionsQuery} from '#/features/trips/queries/use-conditions-query';
import {checkFor} from '#/features/trips/utils/instrument-checks';
import {tripTools} from '#/features/trips/utils/trip-tools';
import {answererOf} from '#/features/visitor-ai/utils/answerer';
import {useVisitorAi} from '#/integrations/ai-connect/use-visitor-ai';

/** The most requests that a brief plan sends to the model: see `planKit`. */
export const BRIEF_PLAN_REQUESTS = 3;

/** One try at a plan, with everything that really happened in it. */
export type PlanRun = Readonly<{
  id: number;
  trip: Trip;
  answerer: Answerer;
  /** What the shop checked against. Null without a forecast. */
  conditions: TripConditions | null;
  steps: ReadonlyArray<PlanStep>;
  requests: ReadonlyArray<ModelRequest>;
  startedAt: number;
  endedAt?: number;
  plan?: KitPlan;
}>;

type Planner = Readonly<{
  run?: PlanRun;
  status: 'idle' | 'waiting' | 'running';
  problem?: string;
  makePlan: (trip: Trip) => void;
  stop: () => void;
  /** Takes the last plan off the map. */
  clear: () => void;
}>;

const PlannerContext = createContext<Planner | null>(null);

export const usePlanner = () => {
  const planner = use(PlannerContext);
  if (!planner) throw new Error('usePlanner needs a PlannerProvider');
  return planner;
};

const withItem = <T extends Readonly<{id: unknown}>>(
  items: ReadonlyArray<T>,
  item: T,
) =>
  items.some(({id}) => id === item.id)
    ? items.map((old) => (old.id === item.id ? item : old))
    : [...items, item];

let lastRun = 0;

type PlannerProviderProps = Readonly<{children: ReactNode}>;

/** Holds the plan for all pages, so a visitor who looks around loses nothing. */
export const PlannerProvider: FC<PlannerProviderProps> = ({children}) => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [run, setRun] = useState<PlanRun>();
  const {start, stop, status, problem} = useVisitorAi({
    requests: BRIEF_PLAN_REQUESTS,
  });

  const makePlan = (trip: Trip) => {
    setRun(undefined);
    start(async (session, signal, by) => {
      const id = ++lastRun;
      // A run that was stopped can still report. It must not touch the next one.
      const change = (next: (current: PlanRun) => PlanRun) =>
        setRun((current) => (current?.id === id ? next(current) : current));

      setRun({
        id,
        trip,
        answerer: answererOf(by),
        conditions: null,
        steps: [],
        requests: [],
        startedAt: performance.now(),
      });
      try {
        const [{planKit}, conditions] = await Promise.all([
          import('#/features/planner/utils/plan-kit'),
          queryClient
            .fetchQuery(conditionsQuery(trip.place, trip.days))
            .catch(() => null),
        ]);
        signal.throwIfAborted();
        change((current) => ({...current, conditions}));
        const place = TRIPS[trip.place];
        const plan = await planKit({
          session,
          trip,
          brief: by.counted,
          signal,
          tripTools: tripTools(place, conditions),
          checkFit: (slug) => {
            const instrument = instrumentBySlug(slug);
            return instrument
              ? checkFor(instrument, place.stops, conditions)
              : null;
          },
          onStep: (step) =>
            change((current) => ({
              ...current,
              steps: withItem(current.steps, step),
            })),
          onRequest: (request) =>
            change((current) => ({
              ...current,
              requests: withItem(current.requests, request),
            })),
        });
        signal.throwIfAborted();
        change((current) => ({...current, plan}));
        if (router.state.location.pathname !== '/') {
          toast.success('Your plan is ready', {
            action: {
              label: 'View',
              onClick: () => void router.navigate({to: '/'}),
            },
          });
        }
      } finally {
        change((current) => ({
          ...current,
          endedAt: performance.now(),
          // A run that was stopped or failed never hears of the lookup it was in.
          steps: current.steps.map((step) =>
            step.status === 'running' ? {...step, status: 'failed'} : step,
          ),
        }));
      }
    });
  };

  return (
    <PlannerContext
      value={{
        run,
        status,
        problem,
        makePlan,
        stop,
        clear: () => setRun(undefined),
      }}
    >
      {children}
    </PlannerContext>
  );
};
