import type {FC} from 'react';

import {useEffect, useRef} from 'react';
import {useLocation} from '@tanstack/react-router';

import {ButtonLink} from '#/components/router/button-link';
import {Button} from '#/components/ui/button';
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from '#/components/ui/item';
import {TOUR_STOPS} from '#/features/tour/data/tour-stops';
import {goToStop, useTourStop} from '#/features/tour/hooks/use-tour';

/** The tour, a strip that stays at the top. It can be left at any stop. */
export const TourStrip: FC = () => {
  const index = useTourStop();
  const path = useLocation({select: ({pathname}) => pathname});
  const place = useRef<HTMLElement>(null);
  const started = index !== null;

  const wasStarted = useRef(started);
  useEffect(() => {
    if (started && !wasStarted.current) place.current?.focus();
    wasStarted.current = started;
  }, [started]);

  const stop = index === null ? undefined : TOUR_STOPS[index];
  if (index === null || !stop) return null;
  const last = index === TOUR_STOPS.length - 1;
  const elsewhere = path !== stop.to;

  return (
    <aside
      ref={place}
      tabIndex={-1}
      aria-label="Tour"
      className="sticky top-7 z-10 mt-4 rounded-lg bg-card"
    >
      <Item variant="outline" size="sm">
        <ItemContent className="basis-80" aria-live="polite">
          <ItemTitle>
            {index + 1} of {TOUR_STOPS.length}: {stop.title}
          </ItemTitle>
          <ItemDescription className="line-clamp-none text-pretty">
            {stop.text}
          </ItemDescription>
        </ItemContent>
        <ItemActions>
          {elsewhere ? (
            <ButtonLink to={stop.to} hash={stop.hash} size="sm">
              {stop.open}
            </ButtonLink>
          ) : null}
          <Button
            size="sm"
            variant={elsewhere ? 'outline' : 'default'}
            onClick={() => goToStop(last ? null : index + 1)}
          >
            {last ? 'Finish' : 'Next'}
          </Button>
          {last ? null : (
            <Button size="sm" variant="ghost" onClick={() => goToStop(null)}>
              Skip the tour
            </Button>
          )}
        </ItemActions>
      </Item>
    </aside>
  );
};
