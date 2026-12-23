import type {FC} from 'react';
import type {PlanRun} from '#/features/planner/views/planner-provider';

import {BulletList} from '#/components/common/bullet-list';
import {Heading} from '#/components/common/heading';
import {Text} from '#/components/common/text';
import {instrumentBySlug} from '#/features/catalog/data/instruments';
import {findingsOf} from '#/features/planner/utils/plan-findings';
import {TRIPS} from '#/features/trips/data/trips';
import {checkFor} from '#/features/trips/utils/instrument-checks';
import {ANSWERER_WORDS} from '#/features/visitor-ai/utils/answerer';

type LeftBehindProps = Readonly<{run: PlanRun}>;

/** What the lookups returned and the plan does not take, with who says why. */
export const LeftBehind: FC<LeftBehindProps> = ({run}) => {
  const {stops} = TRIPS[run.trip.place];
  const left = findingsOf(run.steps, run.trip, run.plan, (slug) => {
    const instrument = instrumentBySlug(slug);
    return instrument ? checkFor(instrument, stops, run.conditions) : null;
  }).filter(({state}) => state === 'passed');
  if (left.length === 0) return null;

  return (
    <div className="flex flex-col gap-2">
      <Heading level={3} size="card">
        Looked at and left out
      </Heading>
      <BulletList
        items={left.map(({slug, reason, by}) => (
          <>
            {instrumentBySlug(slug)?.name}.{' '}
            <Text asChild variant="muted">
              <span>
                {reason
                  ? `${by === 'ai' ? ANSWERER_WORDS[run.answerer].subject : 'The shop'}: ${reason}`
                  : 'No reason given.'}
              </span>
            </Text>
          </>
        ))}
      />
    </div>
  );
};
