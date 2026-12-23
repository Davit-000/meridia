const firstToEnd = (signals: Iterable<AbortSignal>): AbortSignal => {
  const controller = new AbortController();
  const end = (event: Event) =>
    controller.abort((event.target as AbortSignal).reason);
  for (const signal of signals) {
    if (signal.aborted) {
      controller.abort(signal.reason);
      break;
    }
    signal.addEventListener('abort', end, {
      once: true,
      signal: controller.signal,
    });
  }
  return controller.signal;
};

/** `AbortSignal.any`, which Safari has since 17.4. */
export const anySignal = (signals: ReadonlyArray<AbortSignal>): AbortSignal =>
  typeof AbortSignal.any === 'function'
    ? AbortSignal.any([...signals])
    : firstToEnd(signals);

/**
 * Gives it to a browser that lacks it. AI Connect calls it whenever a chat has
 * guards, so in an older Safari no plan and no answer would come about.
 */
export const provideAnySignal = () => {
  if (typeof AbortSignal.any !== 'function') AbortSignal.any = firstToEnd;
};
