import type {FC} from 'react';
import type {KitPlan} from '#/features/planner/schemas/kit-plan-schema';

import {TextLink} from '#/components/router/text-link';
import {instrumentBySlug} from '#/features/catalog/data/instruments';
import {KitTable} from '#/features/reservations/views/kit-table';
import {ReserveKit} from '#/features/reservations/views/reserve-kit-button';

type NotesProps = Readonly<{title: string; notes: ReadonlyArray<string>}>;

const Notes: FC<NotesProps> = ({title, notes}) =>
  notes.length > 0 ? (
    <div>
      <h3 className="font-semibold">{title}</h3>
      <ul className="list-disc pl-5">
        {notes.map((note) => (
          <li key={note}>{note}</li>
        ))}
      </ul>
    </div>
  ) : null;

type PlanViewProps = Readonly<{plan: KitPlan}>;

export const PlanView: FC<PlanViewProps> = ({plan}) => {
  const items = plan.items.map(({slug, quantity}) => ({slug, quantity}));

  return (
    <section aria-labelledby="plan-title" className="flex flex-col gap-5">
      <h2 id="plan-title" className="font-display text-2xl">
        {plan.title}
      </h2>
      <dl className="flex flex-col gap-3">
        {plan.items.map(({slug, reason}) => (
          <div key={slug}>
            <dt>
              <TextLink to="/instruments/$slug" params={{slug}}>
                {instrumentBySlug(slug)?.name}
              </TextLink>
            </dt>
            <dd>{reason}</dd>
          </div>
        ))}
      </dl>
      <KitTable items={items} />
      <ReserveKit items={items}>Reserve this kit</ReserveKit>
      <Notes title="Before you go" notes={plan.advice} />
      <Notes title="Not covered by this kit" notes={plan.gaps} />
    </section>
  );
};
