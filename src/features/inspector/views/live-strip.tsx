import type {FC} from 'react';
import type {TraceEntry} from '#/integrations/ai-connect/trace';

import {useEffect, useState} from 'react';
import {useLocation} from '@tanstack/react-router';
import {
  CheckIcon,
  KeyRoundIcon,
  ShieldCheckIcon,
  SparklesIcon,
  WrenchIcon,
  XIcon,
} from 'lucide-react';

import {ButtonLink} from '#/components/router/button-link';
import {Spinner} from '#/components/ui/spinner';
import {useLiveStep} from '#/features/inspector/hooks/use-live-step';
import {isTool, stepWords} from '#/features/inspector/utils/step-words';
import {useTourStep} from '#/features/tour/hooks/use-tour';
import {useAnswerer} from '#/features/visitor-ai/hooks/use-answerer';
import {MODEL_STEPS, SHOP_CHECK} from '#/integrations/ai-connect/trace';
import {cn} from '#/utils/cn';

const DETAILS = '/under-the-hood';

const iconOf = ({name, status}: TraceEntry) => {
  if (status === 'running') return null;
  if (status !== 'done') return XIcon;
  if (MODEL_STEPS.includes(name)) return SparklesIcon;
  if (name === SHOP_CHECK) return ShieldCheckIcon;
  if (name === 'Passkey') return KeyRoundIcon;
  return isTool(name) ? WrenchIcon : CheckIcon;
};

/** Seconds since a step began to be shown. */
const useSeconds = (running: boolean) => {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setSeconds((count) => count + 1), 1000);
    return () => clearInterval(timer);
  }, [running]);
  return seconds;
};

/**
 * What AI Connect does at this moment, on the line below the header. It takes no
 * room of its own, so nothing moves when it comes and goes, and a screen reader
 * is not told of it. The page with the details has the whole list.
 */
export const LiveStrip: FC = () => {
  const step = useLiveStep();
  const path = useLocation({select: ({pathname}) => pathname});
  const touring = useTourStep() !== null;
  if (!step || path === DETAILS) return null;

  return (
    <aside
      aria-label="At work now"
      className={cn(
        'sticky top-2 z-20 h-0',
        // A small window has room for one strip, and the tour needs it.
        touring && '[@media(width<48rem)_and_(height<48rem)]:hidden',
      )}
    >
      <Step key={step.id} step={step} />
    </aside>
  );
};

const Step: FC<Readonly<{step: TraceEntry}>> = ({step}) => {
  const answerer = useAnswerer();
  const running = step.status === 'running';
  const seconds = useSeconds(running);
  const {what, how} = stepWords(step, answerer ?? 'own');
  const Icon = iconOf(step);

  return (
    <ButtonLink
      to={DETAILS}
      size="xs"
      variant="secondary"
      className="absolute -top-2 left-0 max-w-full tabular-nums"
    >
      {Icon ? (
        <Icon data-icon="inline-start" />
      ) : (
        <Spinner role="presentation" aria-label={undefined} />
      )}
      <span className="truncate">
        {what}: {running && seconds > 0 ? `${seconds} s` : how}
      </span>
      <span className="sr-only">. Show all steps</span>
    </ButtonLink>
  );
};
