import type {MarkState} from '#/features/catalog/views/field-chart';
import type {ChartScene} from '#/features/catalog/utils/chart-scene';
import type {PlanRun} from '#/features/planner/views/planner-provider';

import {useReveal} from '#/components/common/use-reveal';
import {MARKS} from '#/features/catalog/data/chart-marks';
import {instrumentBySlug} from '#/features/catalog/data/instruments';
import {chartRoute} from '#/features/catalog/utils/chart-route';
import {findingsOf} from '#/features/planner/utils/plan-findings';
import {visitsOf} from '#/features/planner/utils/plan-visits';
import {kitTotals} from '#/features/reservations/utils/kit';
import {TOOL, TOOL_TITLES} from '#/features/shop-tools/schemas/tool-schemas';
import {ANSWERER_WORDS} from '#/features/visitor-ai/utils/answerer';
import {formatPrice, formatWeight} from '#/utils/format';

const PASS_MS = 300;
const LAST_MS = 550;
const CLOSE_MS = 950;
const LEG_MS = 500;

const factsOf = (slug: string, available?: number) => {
  const instrument = instrumentBySlug(slug);
  if (!instrument) return undefined;
  const {priceUsd, weightGrams} = instrument;
  return [
    formatPrice(priceUsd),
    formatWeight(weightGrams),
    available === undefined ? null : `${available} in stock`,
  ]
    .filter(Boolean)
    .join(', ');
};

type Note = Readonly<{title: string; detail?: string}>;

/**
 * Plays a run on the chart at a pace that can be followed. It only spaces out
 * what already happened: the guide goes where a finished lookup leads, and the
 * route is drawn once the shop has accepted the plan.
 */
export const usePlanStage = (run?: PlanRun) => {
  const steps = run?.steps ?? [];
  const visits = visitsOf(steps);
  /** How long the guide stays at a place before it goes on. */
  const stay = (index: number) => {
    const visit = visits[index];
    if (!visit) return 0;
    if (visit.close) return CLOSE_MS;
    return visit.step === visits[index + 1]?.step ? PASS_MS : LAST_MS;
  };
  const visited = useReveal(visits.length, (index) => stay(index - 1), run?.id);
  const left = useReveal(
    visited,
    (index) => (index < visited - 1 ? 0 : stay(index)),
    run?.id,
  );
  const caughtUp = left === visits.length;

  const plan = caughtUp ? run?.plan : undefined;
  const items = plan?.items ?? [];
  const route = chartRoute(
    MARKS.filter(({slug}) => items.some((item) => item.slug === slug)),
  );
  const joined = route.slice(0, useReveal(route.length, LEG_MS, run?.id));
  const reached = new Set(joined.map(({slug}) => slug));
  const arrived = plan !== undefined && joined.length === route.length;

  const been = new Set(visits.slice(0, visited).map(({slug}) => slug));
  const here = visits[visited - 1];
  const states = new Map<string, MarkState>(
    plan ? MARKS.map(({slug}) => [slug, 'faded']) : [],
  );
  if (run) {
    for (const {slug, state} of findingsOf(steps, run.trip, plan)) {
      if (plan) {
        const waits = state === 'chosen' && !reached.has(slug);
        states.set(slug, waits ? 'seen' : state);
      } else if (been.has(slug) || state === 'looking') {
        const current = slug === here?.slug && !caughtUp;
        states.set(slug, current ? 'looking' : state);
      }
    }
  }

  const running = run?.endedAt === undefined;
  const lookup = steps.findLast(({status}) => status === 'running');
  let note: Note | undefined;
  if (run && !plan && (running || !caughtUp)) {
    if (!caughtUp && here) {
      const {found} = here.step;
      const available = found.find(({slug}) => slug === here.slug)?.available;
      const name = instrumentBySlug(here.slug)?.name ?? here.slug;
      note = {title: name, detail: factsOf(here.slug, available)};
    } else if (lookup) {
      note = {title: TOOL_TITLES[lookup.name] ?? lookup.name};
    } else {
      const {subject} = ANSWERER_WORDS[run.answerer];
      note = {
        title: `Waiting for ${subject.charAt(0).toLowerCase()}${subject.slice(1)}`,
      };
    }
  }

  const scene: ChartScene = {
    fog: run !== undefined,
    lit: plan ? reached : been,
    raised: reached,
    route: joined,
    guide: note && {
      slug: !caughtUp || lookup ? here?.slug : undefined,
      close: Boolean(here?.close) && !caughtUp,
      searching: caughtUp
        ? lookup?.name === TOOL.searchInstruments
        : here !== undefined && !here.close,
    },
  };

  return {
    states,
    scene,
    note,
    /** The checked plan is on the chart, with its last leg. */
    arrived,
    /** What the part of the kit that the line has reached comes to. */
    soFar: kitTotals(items.filter(({slug}) => reached.has(slug))),
    plan,
  };
};

export type PlanStage = ReturnType<typeof usePlanStage>;
