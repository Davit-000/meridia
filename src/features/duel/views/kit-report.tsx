import type {FC} from 'react';
import type {DuelRun} from '#/features/duel/utils/duel-run';
import type {Side} from '#/features/duel/utils/duel-rules';
import type {FitCheck} from '#/features/trips/utils/instrument-checks';

import {SectionCard} from '#/components/common/section-card';
import {Text} from '#/components/common/text';
import {TextLink} from '#/components/router/text-link';
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from '#/components/ui/item';
import {instrumentBySlug} from '#/features/catalog/data/instruments';
import {kitItems, tryKit} from '#/features/duel/utils/duel-rules';
import {kitTotals} from '#/features/reservations/utils/kit';
import {ReserveKitButton} from '#/features/reservations/views/reserve-kit-button';
import {formatPrice, formatWeight} from '#/utils/format';

type KitReportProps = Readonly<{
  run: DuelRun;
  side: Side;
  title: string;
  /** Today's forecast and path, against which a reservation is checked. */
  checkFit: FitCheck;
}>;

/** One kit after the night: what each instrument brought, and its reservation. */
export const KitReport: FC<KitReportProps> = ({run, side, title, checkFit}) => {
  const {answers, kit} = tryKit(run.duel.place, run.duel[side]);
  const {priceUsd, weightGrams} = kitTotals(kitItems(kit));
  /** The rules have the same one for all of them, and a link has none. */
  const reasonFor = (slug: string) =>
    run.rival === 'scripted'
      ? undefined
      : run.packed.find((item) => item.slug === slug)?.reason;
  const misfits = kit.flatMap((slug) => {
    const check = checkFit(slug);
    return check && !check.fits ? {slug, text: check.text} : [];
  });

  return (
    <SectionCard
      title={title}
      description={`${formatPrice(priceUsd)}, ${formatWeight(weightGrams)}.${
        side === 'theirs' && run.rival === 'scripted'
          ? ' Packed by a fixed rule, not an AI: the most points for the money.'
          : ''
      }`}
    >
      <div className="flex flex-col gap-4">
        <ItemGroup>
          {answers.map(({slug, points, reason}) => (
            <Item
              key={slug}
              role="listitem"
              size="sm"
              className="flex-nowrap border-x-0 px-0"
            >
              <ItemContent>
                <ItemTitle>
                  <TextLink to="/instruments/$slug" params={{slug}}>
                    {instrumentBySlug(slug)!.name}
                  </TextLink>
                </ItemTitle>
                <ItemDescription className="line-clamp-none">
                  {reason ?? 'It worked to the last stop.'}
                </ItemDescription>
                {side === 'theirs' && reasonFor(slug) ? (
                  <ItemDescription className="line-clamp-none">
                    Why it was packed: {reasonFor(slug)}
                  </ItemDescription>
                ) : null}
              </ItemContent>
              <ItemActions className="self-start tabular-nums">
                {points} points
              </ItemActions>
            </Item>
          ))}
        </ItemGroup>
        {misfits.length > 0 ? (
          <Text variant="small">
            Not for today’s forecast, so it cannot be reserved.{' '}
            {misfits
              .map(({slug, text}) => `${instrumentBySlug(slug)!.name}: ${text}`)
              .join(' ')}
          </Text>
        ) : (
          <ReserveKitButton items={kitItems(kit)} label="Reserve this kit" />
        )}
      </div>
    </SectionCard>
  );
};
