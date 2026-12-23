import type {FC, ReactNode} from 'react';
import type {Trip} from '#/features/planner/forms/trip-form/trip-form.schema';
import type {PlanRun} from '#/features/planner/utils/plan-run';
import type {VisitorAiTask} from '#/integrations/ai-connect/use-visitor-ai';

import {createContext, use, useEffect, useState} from 'react';
import {useLocation, useRouter} from '@tanstack/react-router';
import {useQueryClient} from '@tanstack/react-query';
import {toast} from 'sonner';

import {BRIEF_PLAN_REQUESTS} from '#/features/planner/utils/plan-run';
import {TRIPS} from '#/features/trips/data/trips';
import {choosePlace} from '#/features/trips/hooks/use-chosen-place';
import {conditionsQuery} from '#/features/trips/queries/use-conditions-query';
import {fitCheckOf} from '#/features/trips/utils/instrument-checks';
import {tripTools} from '#/features/trips/utils/trip-tools';
import {answererOf} from '#/features/visitor-ai/utils/answerer';
import {useVisitorAi} from '#/integrations/ai-connect/use-visitor-ai';
import {inTime} from '#/utils/in-time';

type Planner = Readonly<
  VisitorAiTask & {
    run?: PlanRun;
    makePlan: (trip: Trip) => void;
    stop: () => void;
    /** Takes the last plan off the map. */
    clear: () => void;
  }
>;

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

/** Without the forecast in this time, the plan goes on without it. */
const FORECAST_MS = 5000;

const READY = 'plan-ready';

let lastRun = 0;

type PlannerProviderProps = Readonly<{children: ReactNode}>;

/** Holds the plan for all pages, so a visitor who looks around loses nothing. */
export const PlannerProvider: FC<PlannerProviderProps> = ({children}) => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [run, setRun] = useState<PlanRun>();
  const {start, stop, ...ai} = useVisitorAi({
    name: 'plan',
    requests: BRIEF_PLAN_REQUESTS,
  });

  // Who opens the planner sees for themselves what became of the plan.
  const atPlanner = useLocation({
    select: ({pathname}) => pathname === '/planner',
  });
  useEffect(() => {
    if (atPlanner) toast.dismiss(READY);
  }, [atPlanner]);

  const makePlan = (trip: Trip) => {
    toast.dismiss(READY);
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
        by,
        conditions: null,
        steps: [],
        requests: [],
        startedAt: performance.now(),
      });
      try {
        const [{planKit}, conditions] = await Promise.all([
          import('#/features/planner/utils/plan-kit'),
          inTime(
            queryClient.fetchQuery(conditionsQuery(trip.place, trip.days)),
            FORECAST_MS,
          ),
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
          checkFit: fitCheckOf(place, conditions),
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
        if (router.state.location.pathname !== '/planner') {
          toast.success('Your plan is ready', {
            id: READY,
            // A plan takes long enough for the visitor to be elsewhere.
            duration: Infinity,
            closeButton: true,
            action: {
              label: 'View',
              onClick: () => {
                choosePlace(trip.place);
                void router.navigate({to: '/planner'});
              },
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
        ...ai,
        makePlan,
        stop,
        clear: () => setRun(undefined),
      }}
    >
      {children}
    </PlannerContext>
  );
};
