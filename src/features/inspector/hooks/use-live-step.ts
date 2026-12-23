import {useEffect, useState} from 'react';
import {useSelector} from '@tanstack/react-store';

import {traceAtom} from '#/integrations/ai-connect/trace';

/** Long enough to read one step, and shorter when many wait behind it. */
const READ_MS = 900;
const HURRY_MS = 300;
const HURRY_FROM = 4;
/** How long the last step stays when nothing follows. */
const REST_MS = 4000;

/**
 * The step of the trace to show now, or undefined when nothing happened for a
 * while. Lookups take a few milliseconds each, so they are spaced out: a step
 * can be shown a little after it happened, and never before.
 */
export const useLiveStep = () => {
  const entries = useSelector(traceAtom);
  /** The last step that was shown for long enough. */
  const [past, setPast] = useState(0);
  // The newest comes first.
  const waiting = entries.filter(({id}) => id > past);
  const step = waiting.at(-1);
  const id = step?.id;
  const behind = waiting.length - 1;
  // One that takes long, such as a second person, holds nothing else up.
  const stays = step?.status === 'running' && behind === 0;
  const ms = behind === 0 ? REST_MS : behind < HURRY_FROM ? READ_MS : HURRY_MS;

  useEffect(() => {
    if (id === undefined || stays) return;
    const timer = setTimeout(() => setPast(id), ms);
    return () => clearTimeout(timer);
  }, [id, stays, ms]);

  return step;
};
