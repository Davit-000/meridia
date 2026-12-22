import type {FC} from 'react';
import type {KitPlan} from '#/features/planner/schemas/kit-plan-schema';

import {BulletList} from '#/components/common/bullet-list';
import {Heading} from '#/components/common/heading';
import {SectionCard} from '#/components/common/section-card';
import {TextLink} from '#/components/router/text-link';
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from '#/components/ui/item';
import {instrumentBySlug} from '#/features/catalog/data/instruments';
import {KitTable} from '#/features/reservations/views/kit-table';
import {ReserveKitButton} from '#/features/reservations/views/reserve-kit-button';

type NotesProps = Readonly<{title: string; notes: ReadonlyArray<string>}>;

const Notes: FC<NotesProps> = ({title, notes}) =>
  notes.length > 0 ? (
    <div className="flex flex-col gap-2">
      <Heading level={3} size="card">
        {title}
      </Heading>
      <BulletList items={notes} />
    </div>
  ) : null;

type PlanCardProps = Readonly<{plan: KitPlan}>;

export const PlanCard: FC<PlanCardProps> = ({plan}) => {
  const items = plan.items.map(({slug, quantity}) => ({slug, quantity}));

  return (
    <SectionCard
      title={plan.title}
      footer={<ReserveKitButton items={items} label="Reserve this kit" />}
    >
      <div className="flex flex-col gap-6">
        <ItemGroup>
          {plan.items.map(({slug, reason}) => (
            <Item
              key={slug}
              role="listitem"
              size="sm"
              className="border-x-0 px-0"
            >
              <ItemContent>
                <ItemTitle>
                  <TextLink to="/instruments/$slug" params={{slug}}>
                    {instrumentBySlug(slug)?.name}
                  </TextLink>
                </ItemTitle>
                <ItemDescription className="line-clamp-none">
                  {reason}
                </ItemDescription>
              </ItemContent>
            </Item>
          ))}
        </ItemGroup>
        <KitTable items={items} />
        <Notes title="Before you go" notes={plan.advice} />
        <Notes title="Not covered by this kit" notes={plan.gaps} />
      </div>
    </SectionCard>
  );
};
