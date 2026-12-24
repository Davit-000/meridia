import type {FC} from 'react';

import {useEffect, useRef, useState} from 'react';
import {useLocation, useRouter} from '@tanstack/react-router';
import {XIcon} from 'lucide-react';

import {ButtonLink} from '#/components/router/button-link';
import {Button} from '#/components/ui/button';
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from '#/components/ui/item';
import {RESERVE_QUESTION} from '#/features/assistant/data/reserve-question';
import {useAssistant} from '#/features/assistant/views/assistant-provider';
import {TOUR_STEPS} from '#/features/tour/data/tour-steps';
import {goToStep, useTourStep} from '#/features/tour/hooks/use-tour';
import {cn} from '#/utils/cn';

/**
 * A window with no room for the header, the strip and the button of a step. Its
 * page starts at the strip.
 */
const SMALL = '(width < 48rem) and (height < 48rem)';

/** The tour, a strip above the page. It goes along from page to page. */
export const TourStrip: FC = () => {
  const index = useTourStep();
  const {draft, open} = useAssistant();
  const path = useLocation({select: ({pathname}) => pathname});
  const place = useRef<HTMLElement>(null);
  /** The assistant is there on every page, so the first step needs no other. */
  const [asked, setAsked] = useState(false);
  const started = index !== null;

  const wasStarted = useRef(started);
  useEffect(() => {
    if (started && !wasStarted.current) place.current?.focus();
    wasStarted.current = started;
  }, [started]);

  const router = useRouter();
  useEffect(() => {
    if (!started) return;
    return router.subscribe('onRendered', ({pathChanged, toLocation}) => {
      const here = TOUR_STEPS.some(({link}) => link.to === toLocation.pathname);
      if (!pathChanged || !here || !window.matchMedia(SMALL).matches) return;
      place.current?.scrollIntoView();
    });
  }, [router, started]);

  const step = index === null ? undefined : TOUR_STEPS[index];
  if (index === null || !step) return null;
  const next = TOUR_STEPS[index + 1];
  const first = index === 0;
  const toDo = first ? !asked && !open : path !== step.link.to;

  const go = (to: number | null) => {
    setAsked(false);
    goToStep(to);
  };

  return (
    <aside
      ref={place}
      tabIndex={-1}
      aria-label="Tour"
      // Its own scrolling goes to the very edge, past the page's padding.
      className="z-10 mt-4 -scroll-mt-6 rounded-lg bg-card @3xl/page:sticky @3xl/page:top-7"
    >
      <Item
        variant="outline"
        size="sm"
        // On a phone, a button more than Next needs a line of its own.
        className={cn(
          'py-1.5 @3xl/page:py-3',
          first || toDo ? 'pb-2.5' : 'flex-nowrap',
        )}
      >
        <ItemContent
          className={first || toDo ? 'basis-80' : undefined}
          aria-live="polite"
        >
          <ItemTitle>
            {index + 1} of {TOUR_STEPS.length}: {step.how}
          </ItemTitle>
          <ItemDescription className="line-clamp-none text-pretty">
            {step.why}
          </ItemDescription>
        </ItemContent>
        <ItemActions className="flex-wrap">
          {first ? (
            <Button
              size="sm"
              variant={toDo ? 'default' : 'outline'}
              onClick={() => {
                setAsked(true);
                draft(RESERVE_QUESTION);
              }}
            >
              {step.open}
            </Button>
          ) : toDo ? (
            <ButtonLink {...step.link} size="sm">
              {step.open}
            </ButtonLink>
          ) : null}
          {next ? (
            <ButtonLink
              {...next.link}
              size="sm"
              variant={toDo ? 'outline' : 'default'}
              onClick={() => go(index + 1)}
            >
              Next
            </ButtonLink>
          ) : (
            <Button
              size="sm"
              variant={toDo ? 'outline' : 'default'}
              onClick={() => go(null)}
            >
              Finish
            </Button>
          )}
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label="Leave the tour"
            onClick={() => go(null)}
          >
            <XIcon />
          </Button>
        </ItemActions>
      </Item>
    </aside>
  );
};
